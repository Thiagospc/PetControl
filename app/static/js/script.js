let animais = [];
let ordenacaoAscendente = true;
let dashPaginaAtual = 1;
let dashPorPagina = 5;
let paginaAtual = 1;
let porPagina = 10;

const CHART_COLORS = [
    '#3b82f6',
    '#06b6d4',
    '#6366f1',
    '#38bdf8',
    '#8b5cf6',
    '#0ea5e9',
    '#10b981',
    '#f59e0b'
];

const views = document.querySelectorAll('.view');
const navItems = document.querySelectorAll('.nav-item');
const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const formAnimal = document.getElementById('form-animal');
const btnNovo = document.getElementById('btn-novo');
const btnCancelar = document.getElementById('btn-cancelar');
const modalClose = document.getElementById('modal-close');
const chartTooltip = document.getElementById('chart-tooltip');
const menuToggle = document.getElementById('menu-toggle');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');

async function carregarAnimais() {
    const resp = await fetch('/pets');
    animais = await resp.json();
}

if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('-translate-x-full');
        sidebarOverlay.classList.toggle('hidden');
    });
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => {
        sidebar.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
    });
}

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        ativarView(view);
        navItems.forEach(n => n.classList.remove('active'));
        item.classList.add('active');
        if (window.innerWidth < 768) {
            sidebar.classList.add('-translate-x-full');
            sidebarOverlay.classList.add('hidden');
        }
    });
});

function ativarView(viewName) {
    views.forEach(v => v.classList.remove('active'));
    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) targetView.classList.add('active');

    const titles = {
        dashboard: { title: 'Dashboard', subtitle: 'Visão geral do cadastro de animais' },
        lista: { title: 'Animais', subtitle: 'Gerencie todos os animais cadastrados' },
        consulta: { title: 'Consulta por Espécie', subtitle: 'Filtre animais por espécie informada' }
    };
    if (titles[viewName]) {
        pageTitle.textContent = titles[viewName].title;
        pageSubtitle.textContent = titles[viewName].subtitle;
    }

    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'lista') renderLista();
    if (viewName === 'consulta') renderConsulta();
}

async function renderDashboard() {
    await carregarAnimais();

    document.getElementById('stat-total').textContent = animais.length;
    document.getElementById('stat-caes').textContent = animais.filter(a => a.especie.toLowerCase() === 'cachorro').length;
    document.getElementById('stat-gatos').textContent = animais.filter(a => a.especie.toLowerCase() === 'gato').length;
    document.getElementById('stat-outros').textContent = animais.filter(a => !['cachorro', 'gato'].includes(a.especie.toLowerCase())).length;

    renderChart();

    const lista = [...animais];
    const tbody = document.getElementById('dashboard-table-body');
    if (!tbody) return;

    const total = lista.length;
    const totalPaginas = Math.max(1, Math.ceil(total / dashPorPagina));

    if (dashPaginaAtual > totalPaginas) dashPaginaAtual = totalPaginas;
    if (dashPaginaAtual < 1) dashPaginaAtual = 1;

    const inicio = (dashPaginaAtual - 1) * dashPorPagina;
    const fim = inicio + dashPorPagina;
    const pagina = lista.slice(inicio, fim);

    if (pagina.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty-state">Nenhum animal cadastrado ainda.</td></tr>`;
    } else {
        tbody.innerHTML = pagina.map(a => `
            <tr class="hover:bg-blue-500/10 transition-colors border-b border-blue-500/10">
                <td class="px-4 py-3 text-slate-100">#${a.codigo}</td>
                <td class="px-4 py-3 text-slate-100">${a.nome}</td>
                <td class="px-4 py-3"><span class="badge">${a.especie}</span></td>
                <td class="px-4 py-3 text-slate-100">${a.idade} anos</td>
            </tr>
        `).join('');
    }

    const info = document.getElementById('dash-info-paginacao');
    const pagAtualEl = document.getElementById('dash-pagina-atual');
    const btnPrimeira = document.getElementById('dash-pag-primeira');
    const btnAnterior = document.getElementById('dash-pag-anterior');
    const btnProxima = document.getElementById('dash-pag-proxima');
    const btnUltima = document.getElementById('dash-pag-ultima');

    if (info) {
        const de = total === 0 ? 0 : inicio + 1;
        const ate = Math.min(fim, total);
        info.textContent = `${de}-${ate} de ${total}`;
    }
    if (pagAtualEl) pagAtualEl.textContent = dashPaginaAtual;

    const semAnterior = dashPaginaAtual <= 1;
    const semProxima = dashPaginaAtual >= totalPaginas;

    if (btnPrimeira) btnPrimeira.disabled = semAnterior;
    if (btnAnterior) btnAnterior.disabled = semAnterior;
    if (btnProxima) btnProxima.disabled = semProxima;
    if (btnUltima) btnUltima.disabled = semProxima;
}

function renderChart() {
    const svg = document.getElementById('species-chart');
    const legend = document.getElementById('chart-legend');
    const totalEl = document.getElementById('chart-total');
    if (!svg || !legend || !totalEl) return;

    const contagem = {};
    animais.forEach(a => {
        const esp = a.especie.trim().charAt(0).toUpperCase() + a.especie.trim().slice(1).toLowerCase();
        contagem[esp] = (contagem[esp] || 0) + 1;
    });

    const dados = Object.entries(contagem)
        .map(([especie, total]) => ({ especie, total }))
        .sort((a, b) => b.total - a.total);

    const totalGeral = animais.length;
    totalEl.textContent = totalGeral;

    svg.querySelectorAll('.donut-segment').forEach(el => el.remove());
    legend.innerHTML = '';

    if (dados.length === 0) {
        legend.innerHTML = `<span class="text-slate-500 text-xs">Sem dados para exibir</span>`;
        return;
    }

    const raio = 75;
    const circunferencia = 2 * Math.PI * raio;
    let offset = 0;

    dados.forEach((d, i) => {
        const cor = CHART_COLORS[i % CHART_COLORS.length];
        const fracao = d.total / totalGeral;
        const comprimento = fracao * circunferencia;

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', '100');
        circle.setAttribute('cy', '100');
        circle.setAttribute('r', String(raio));
        circle.setAttribute('fill', 'transparent');
        circle.setAttribute('stroke', cor);
        circle.setAttribute('stroke-width', '30');
        circle.setAttribute('stroke-dasharray', `${comprimento} ${circunferencia - comprimento}`);
        circle.setAttribute('stroke-dashoffset', String(-offset));
        circle.classList.add('donut-segment');

        circle.addEventListener('mousemove', (e) => mostrarTooltip(e, d, fracao, cor));
        circle.addEventListener('mouseleave', esconderTooltip);

        svg.appendChild(circle);
        offset += comprimento;

        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        legendItem.innerHTML = `
            <span class="legend-color" style="background:${cor}"></span>
            <span>${d.especie}</span>
            <span class="legend-count">(${d.total})</span>
        `;

        legendItem.addEventListener('mouseenter', () => {
            svg.querySelectorAll('.donut-segment').forEach(seg => seg.style.opacity = '0.3');
            circle.style.opacity = '1';
            circle.setAttribute('stroke-width', '36');
        });
        legendItem.addEventListener('mouseleave', () => {
            svg.querySelectorAll('.donut-segment').forEach(seg => {
                seg.style.opacity = '1';
                seg.setAttribute('stroke-width', '30');
            });
        });

        legend.appendChild(legendItem);
    });
}

function mostrarTooltip(event, dado, fracao, cor) {
    if (!chartTooltip) return;
    const percentual = (fracao * 100).toFixed(1);
    chartTooltip.innerHTML = `
        <strong style="color:${cor}">${dado.especie}</strong><br>
        ${dado.total} animal(is) • ${percentual}%
    `;
    chartTooltip.style.left = `${event.clientX + 15}px`;
    chartTooltip.style.top = `${event.clientY - 15}px`;
    chartTooltip.classList.add('visible');
}

function esconderTooltip() {
    if (chartTooltip) chartTooltip.classList.remove('visible');
}

async function renderLista(filtro = '') {
    if (animais.length === 0) await carregarAnimais();

    const tbody = document.getElementById('lista-table-body');
    if (!tbody) return;

    let lista = [...animais];

    if (filtro) {
        const f = filtro.toLowerCase();
        lista = lista.filter(a =>
            a.nome.toLowerCase().includes(f) ||
            String(a.codigo).includes(f)
        );
    }

    const total = lista.length;
    const totalPaginas = Math.max(1, Math.ceil(total / porPagina));

    if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;
    if (paginaAtual < 1) paginaAtual = 1;

    const inicio = (paginaAtual - 1) * porPagina;
    const fim = inicio + porPagina;
    const pagina = lista.slice(inicio, fim);

    if (pagina.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Nenhum animal encontrado.</td></tr>`;
    } else {
        tbody.innerHTML = pagina.map(a => `
            <tr class="hover:bg-blue-500/10 transition-colors border-b border-blue-500/10">
                <td class="px-4 py-3 text-slate-100">#${a.codigo}</td>
                <td class="px-4 py-3 text-slate-100">${a.nome}</td>
                <td class="px-4 py-3"><span class="badge">${a.especie}</span></td>
                <td class="px-4 py-3 text-slate-100">${a.idade} anos</td>
                <td class="px-4 py-3 text-slate-100">${a.tutor}</td>
                <td class="px-4 py-3 whitespace-nowrap">
                    <button class="btn-edit" onclick="editarAnimal(${a.codigo})">✎ Editar</button>
                    <button class="btn-danger" onclick="excluirAnimal(${a.codigo})">🗑 Excluir</button>
                </td>
            </tr>
        `).join('');
    }

    const info = document.getElementById('info-paginacao');
    const pagAtualEl = document.getElementById('pagina-atual');
    const btnPrimeira = document.getElementById('pag-primeira');
    const btnAnterior = document.getElementById('pag-anterior');
    const btnProxima = document.getElementById('pag-proxima');
    const btnUltima = document.getElementById('pag-ultima');

    if (info) {
        const de = total === 0 ? 0 : inicio + 1;
        const ate = Math.min(fim, total);
        info.textContent = `${de}-${ate} de ${total}`;
    }
    if (pagAtualEl) pagAtualEl.textContent = paginaAtual;

    const semAnterior = paginaAtual <= 1;
    const semProxima = paginaAtual >= totalPaginas;

    if (btnPrimeira) btnPrimeira.disabled = semAnterior;
    if (btnAnterior) btnAnterior.disabled = semAnterior;
    if (btnProxima) btnProxima.disabled = semProxima;
    if (btnUltima) btnUltima.disabled = semProxima;
}

async function renderConsulta(especie = '') {
    const tbody = document.getElementById('consulta-table-body');
    if (!tbody) return;

    if (!especie) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Digite uma espécie para consultar.</td></tr>`;
        return;
    }

    const resp = await fetch(`/pets/especie/${encodeURIComponent(especie)}`);
    const lista = await resp.json();

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Nenhum animal dessa espécie encontrado.</td></tr>`;
        return;
    }

    tbody.innerHTML = lista.map(a => `
        <tr class="hover:bg-blue-500/10 transition-colors border-b border-blue-500/10">
            <td class="px-4 py-3 text-slate-100">#${a.codigo}</td>
            <td class="px-4 py-3 text-slate-100">${a.nome}</td>
            <td class="px-4 py-3"><span class="badge">${a.especie}</span></td>
            <td class="px-4 py-3 text-slate-100">${a.idade} anos</td>
            <td class="px-4 py-3 text-slate-100">${a.tutor}</td>
        </tr>
    `).join('');
}

function abrirModal(modo = 'create', animal = null) {
    modalOverlay.classList.add('active');
    document.getElementById('form-mode').value = modo;
    if (modo === 'edit' && animal) {
        modalTitle.textContent = `Editar Animal #${animal.codigo}`;
        document.getElementById('codigo').value = animal.codigo;
        document.getElementById('codigo').disabled = true;
        document.getElementById('nome').value = animal.nome;
        document.getElementById('especie').value = animal.especie;
        document.getElementById('idade').value = animal.idade;
        document.getElementById('tutor').value = animal.tutor;
    } else {
        modalTitle.textContent = 'Novo Animal';
        formAnimal.reset();
        document.getElementById('codigo').disabled = false;
    }
}

function fecharModal() {
    modalOverlay.classList.remove('active');
    formAnimal.reset();
    document.getElementById('codigo').disabled = false;
}

btnNovo.addEventListener('click', () => abrirModal('create'));
btnCancelar.addEventListener('click', fecharModal);
modalClose.addEventListener('click', fecharModal);
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) fecharModal();
});

formAnimal.addEventListener('submit', async (e) => {
    e.preventDefault();
    const modo = document.getElementById('form-mode').value;
    const animal = {
        codigo: parseInt(document.getElementById('codigo').value),
        nome: document.getElementById('nome').value.trim(),
        especie: document.getElementById('especie').value.trim(),
        idade: parseInt(document.getElementById('idade').value),
        tutor: document.getElementById('tutor').value.trim()
    };

    if (modo === 'create') {
        const resp = await fetch('/pets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(animal)
        });
        if (resp.status === 409) {
            showToast('Já existe um animal com esse código!', 'error');
            return;
        }
        showToast('Animal cadastrado com sucesso!', 'success');
    } else {
        await fetch(`/pets/${animal.codigo}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(animal)
        });
        showToast('Animal atualizado com sucesso!', 'success');
    }

    fecharModal();
    await renderDashboard();
    await renderLista();
});

function editarAnimal(codigo) {
    const animal = animais.find(a => a.codigo === codigo);
    if (animal) abrirModal('edit', animal);
}

async function excluirAnimal(codigo) {
    if (!confirm(`Tem certeza que deseja excluir o animal #${codigo}?`)) return;
    await fetch(`/pets/${codigo}`, { method: 'DELETE' });
    showToast('Animal excluído com sucesso!', 'success');
    await renderDashboard();
    await renderLista();
}

document.getElementById('search-input')?.addEventListener('input', (e) => {
    paginaAtual = 1;
    renderLista(e.target.value);
});

document.getElementById('btn-ordenar')?.addEventListener('click', async () => {
    if (animais.length === 0) await carregarAnimais();
    animais.sort((a, b) => {
        if (ordenacaoAscendente) return a.nome.localeCompare(b.nome);
        return b.nome.localeCompare(a.nome);
    });
    ordenacaoAscendente = !ordenacaoAscendente;
    renderLista(document.getElementById('search-input')?.value || '');
    showToast(`Ordenado por nome (${ordenacaoAscendente ? 'Z-A' : 'A-Z'})`, 'success');
});

document.getElementById('btn-consultar-especie')?.addEventListener('click', () => {
    const especie = document.getElementById('especie-input').value.trim();
    renderConsulta(especie);
});

document.getElementById('especie-input')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const especie = e.target.value.trim();
        renderConsulta(especie);
    }
});

document.getElementById('por-pagina')?.addEventListener('change', (e) => {
    porPagina = parseInt(e.target.value);
    paginaAtual = 1;
    renderLista(document.getElementById('search-input')?.value || '');
});

document.getElementById('pag-primeira')?.addEventListener('click', () => {
    paginaAtual = 1;
    renderLista(document.getElementById('search-input')?.value || '');
});

document.getElementById('pag-anterior')?.addEventListener('click', () => {
    if (paginaAtual > 1) paginaAtual--;
    renderLista(document.getElementById('search-input')?.value || '');
});

document.getElementById('pag-proxima')?.addEventListener('click', () => {
    paginaAtual++;
    renderLista(document.getElementById('search-input')?.value || '');
});

document.getElementById('pag-ultima')?.addEventListener('click', () => {
    const filtro = document.getElementById('search-input')?.value || '';
    let lista = [...animais];
    if (filtro) {
        const f = filtro.toLowerCase();
        lista = lista.filter(a => a.nome.toLowerCase().includes(f) || String(a.codigo).includes(f));
    }
    paginaAtual = Math.max(1, Math.ceil(lista.length / porPagina));
    renderLista(filtro);
});

document.getElementById('dash-por-pagina')?.addEventListener('change', (e) => {
    dashPorPagina = parseInt(e.target.value);
    dashPaginaAtual = 1;
    renderDashboard();
});

document.getElementById('dash-pag-primeira')?.addEventListener('click', () => {
    dashPaginaAtual = 1;
    renderDashboard();
});

document.getElementById('dash-pag-anterior')?.addEventListener('click', () => {
    if (dashPaginaAtual > 1) dashPaginaAtual--;
    renderDashboard();
});

document.getElementById('dash-pag-proxima')?.addEventListener('click', () => {
    dashPaginaAtual++;
    renderDashboard();
});

document.getElementById('dash-pag-ultima')?.addEventListener('click', () => {
    const totalPaginas = Math.max(1, Math.ceil(animais.length / dashPorPagina));
    dashPaginaAtual = totalPaginas;
    renderDashboard();
});

document.getElementById('btn-exportar')?.addEventListener('click', () => {
    window.location.href = '/pets/exportar';
});

document.getElementById('input-importar')?.addEventListener('change', async (e) => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    const formData = new FormData();
    formData.append('arquivo', arquivo);
    const resp = await fetch('/pets/importar', { method: 'POST', body: formData });
    const dados = await resp.json();
    if (resp.ok) {
        showToast(`Backup importado: ${dados.importados} registros.`, 'success');
        await renderDashboard();
        await renderLista();
    } else {
        showToast(dados.erro || 'Erro ao importar.', 'error');
    }
    e.target.value = '';
});

function showToast(mensagem, tipo = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.textContent = mensagem;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

document.addEventListener('DOMContentLoaded', async () => {
    await carregarAnimais();
    await renderDashboard();
    await renderLista();
});
# PetControl — NAP2 Tema 4 (Cadastro de Animais de Estimação)

Trabalho prático da disciplina **Técnicas de Programação II** — UFRA, Bacharelado em Sistemas de Informação.

- **Tema:** 4 — Sistema de cadastro de animais de estimação
- **Dupla:** David Alves e Thiago Santos
- **Stack:** Python + Flask + PostgreSQL + psycopg2 + HTML/CSS (Tailwind via CDN) + JavaScript puro

---

## 1. Objetivo do trabalho

Desenvolver um sistema de cadastro de animais de estimação com:

- Cadastro, listagem, busca, alteração e exclusão de registros
- Ordenação por um campo
- Consulta específica: exibir animais de uma espécie informada
- Persistência dos dados
- Exportação e importação dos dados em arquivo `.txt` (backup/restauração)

Cada animal é representado por um dicionário com as chaves:

```
codigo, nome, especie, idade, tutor
```

---

## 2. Funcionalidades atendidas (seção 4 do enunciado)

| Item | Funcionalidade | Onde está |
|---|---|---|
| 4.1 | Cadastro com verificação de duplicidade | `POST /pets` + modal "Novo Animal" |
| 4.2 | Listagem organizada | `GET /pets` + aba "Animais" e Dashboard |
| 4.3 | Busca por identificador | `GET /pets/<codigo>` + filtro na aba Animais |
| 4.4 | Alteração preservando o identificador | `PUT /pets/<codigo>` + modal "Editar" (campo código travado) |
| 4.5 | Exclusão | `DELETE /pets/<codigo>` + botão Excluir |
| 4.6 | Ordenação | Botão "Ordenar" (por nome, A-Z / Z-A) |
| 4.7 | Consulta específica por espécie | `GET /pets/especie/<especie>` + aba "Consulta por Espécie" |
| 4.8 | Gravação em `.txt` | Exportar (backup) via `GET /pets/exportar` + `exportar_txt()` |
| 4.9 | Recuperação do `.txt` | Importar (restauração) via `POST /pets/importar` + `importar_txt()` + `restaurar_banco()` |

Observação validada com a professora: o PostgreSQL é a persistência oficial do sistema; o `.txt` funciona como **backup/restauração** acionado pelos botões Exportar e Importar.

---

## 3. Arquitetura geral

```
Navegador (HTML + Tailwind + JS)
        │  fetch() JSON / FormData
        ▼
Flask (app.py)  ── rotas REST
        │
        ▼
core/operacoes.py  ── funções SQL (CRUD + busca por espécie + export/import)
        │
        ▼
core/database.py  ── conexão psycopg2 via .env
        │
        ▼
PostgreSQL (database: animais, schema: animais, tabela: pet)
```

---

## 4. Estrutura de arquivos

```
projeto/
├── .env                  (não versionar — credenciais do PostgreSQL)
├── .env.example          (modelo das variáveis)
├── .gitignore
├── requirements.txt      (dependências)
├── animals.sql / tables.sql  (script de criação da tabela + dados iniciais)
├── animais.txt           (arquivo de backup/restauração)
├── README.md
├── docs/
│   ├── dashboard.png
│   ├── lista-animais.png
│   └── consulta-especie.png
└── app/
    ├── app.py            (rotas Flask)
    ├── core/
    │   ├── __init__.py
    │   ├── database.py   (conexão com o banco)
    │   └── operacoes.py  (funções de acesso ao banco)
    ├── static/
    │   ├── css/style.css
    │   └── js/script.js
    └── templates/
        └── index.html
```

---

## 5. Banco de dados

- **SGBD:** PostgreSQL
- **Database:** `animais`
- **Schema:** `animais`
- **Tabela:** `animais.pet`

### Script de criação (`tables.sql`)

```sql
CREATE TABLE animais.pet (
    codigo INTEGER PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    especie VARCHAR(50) NOT NULL,
    idade INTEGER NOT NULL CHECK (idade >= 0),
    tutor VARCHAR(100) NOT NULL
);
```

Os 10 registros fictícios iniciais são inseridos com `INSERT INTO animais.pet ...`.

---

## 6. Backend — Flask

### `app.py` (rotas)

| Método | Rota | Função | O que faz |
|---|---|---|---|
| GET | `/` | `index` | Renderiza `index.html` |
| GET | `/pets` | `listar_pets` | Lista todos os animais (JSON) |
| POST | `/pets` | `inserir_pet` | Insere animal; retorna 409 se o código já existir |
| GET | `/pets/<int:codigo>` | `buscar_pet` | Busca um animal; 404 se não existir |
| PUT | `/pets/<int:codigo>` | `atualizar_pet` | Atualiza mantendo o código |
| DELETE | `/pets/<int:codigo>` | `excluir_pet` | Exclui pelo código |
| GET | `/pets/especie/<especie>` | `pets_por_especie` | Consulta específica do tema |
| GET | `/pets/exportar` | `exportar_pets` | Gera e baixa `animais.txt` |
| POST | `/pets/importar` | `importar_pets` | Lê `.txt` enviado e restaura o banco |

### `core/database.py`

- Carrega variáveis do `.env` com `python-dotenv`
- Monta o dicionário `DB_CONFIG` (`host`, `port`, `dbname`, `user`, `password`)
- `conectar()` retorna uma conexão `psycopg2`

### `core/operacoes.py`

Funções principais:

- `listar_animais()` — `SELECT ... ORDER BY codigo`
- `buscar_animal(codigo)` — `SELECT ... WHERE codigo = %s`
- `buscar_por_especie(especie)` — `WHERE LOWER(especie) LIKE LOWER(%s) ORDER BY nome`
- `inserir_animal(...)` — `INSERT` + `commit`
- `atualizar_animal(...)` — `UPDATE` + `commit`
- `excluir_animal(codigo)` — `DELETE` + `commit`
- `exportar_txt()` — grava `animais.txt` com `codigo;nome;especie;idade;tutor` por linha
- `importar_txt()` — lê o `.txt`, separa por `;`, converte `codigo` e `idade` para `int`, devolve lista de dicionários
- `restaurar_banco(animais)` — `TRUNCATE` + reinsere os registros importados

> **Dicionários no projeto:** `DB_CONFIG` é um dicionário; o `RealDictCursor` retorna cada linha como dicionário, e `fetchall()` devolve uma **lista de dicionários** — exatamente a estrutura exigida pelo enunciado.

---

## 7. Frontend

### `index.html`

- Tailwind CSS via CDN
- Sidebar com navegação entre **Dashboard**, **Animais** e **Consulta por Espécie**
- Botões **Exportar** e **Importar** no topo
- Modal de cadastro/edição
- Tabelas com IDs usados pelo JS (`dashboard-table-body`, `lista-table-body`, `consulta-table-body`)
- Elementos de paginação (Dashboard e Lista)
- Container de toasts

### `style.css`

Complementa o Tailwind com:

- Estado ativo do menu (`.nav-item.active`)
- Transição entre views (`.view.active` + `@keyframes fadeIn`)
- Estilos do gráfico SVG (`.donut-hole`, `.donut-segment`)
- Legenda do gráfico (`.legend-item`)
- Tooltip do gráfico (`#chart-tooltip.visible`)
- Modal (`#modal-overlay.active`)
- Toasts (`.toast`, `.toast.success/.error/.warning`)
- Badges e botões de ação (`.badge`, `.btn-edit`, `.btn-danger`)

### `script.js`

- `carregarAnimais()` — `fetch('/pets')` e popula o array `animais`
- `renderDashboard()` — estatísticas, gráfico, tabela paginada (5 por página)
- `renderChart()` — gráfico donut SVG dinâmico + legenda + tooltip
- `renderLista(filtro)` — tabela completa paginada (10 por página) + busca
- `renderConsulta(especie)` — chama `/pets/especie/<especie>`
- `abrirModal/fecharModal` — controla o modal
- Submit do formulário — `POST /pets` (create) ou `PUT /pets/<codigo>` (edit)
- `editarAnimal(codigo)` — abre o modal preenchido
- `excluirAnimal(codigo)` — `DELETE /pets/<codigo>`
- Ordenação — `sort()` por `nome` (A-Z / Z-A)
- Paginação — eventos dos botões `« ‹ › »` e do seletor de registros por página
- Exportar — redireciona para `/pets/exportar`
- Importar — envia `FormData` para `/pets/importar`
- `showToast(...)` — notificações
- `DOMContentLoaded` — carrega dados e renderiza

---

## 8. Fluxos principais

### Cadastrar
1. Usuário clica em **+ Novo Animal** → modal abre
2. Preenche e envia → `POST /pets` com JSON
3. Flask verifica duplicidade (`buscar_animal`); se existir, retorna 409
4. `operacoes.inserir_animal` executa `INSERT` no PostgreSQL
5. Frontend mostra toast e recarrega Dashboard e Lista

### Editar
1. Usuário clica em **Editar** na linha
2. Modal abre com título "Editar Animal #X" e campos preenchidos (código desabilitado)
3. Ao salvar → `PUT /pets/<codigo>`
4. `operacoes.atualizar_animal` executa `UPDATE`
5. Frontend mostra toast e recarrega

### Excluir
1. Usuário clica em **Excluir** → `confirm()`
2. `DELETE /pets/<codigo>`
3. `operacoes.excluir_animal` executa `DELETE`
4. Frontend mostra toast e recarrega

### Consulta por espécie (consulta específica do Tema 4)
1. Usuário digita a espécie na aba "Consulta por Espécie"
2. `GET /pets/especie/<especie>`
3. `operacoes.buscar_por_especie` usa `LOWER(especie) LIKE LOWER(%s)`
4. Tabela exibe os resultados ou mensagem de "nenhum encontrado"

### Exportar (backup)
1. Clique em **Exportar** → `GET /pets/exportar`
2. Flask gera o conteúdo em memória e devolve como `animais.txt` (download)
3. Formato de cada linha: `codigo;nome;especie;idade;tutor`

### Importar (restauração)
1. Clique em **Importar** → seleciona um `.txt`
2. JS envia `FormData` para `POST /pets/importar`
3. Flask lê o arquivo, converte cada linha em dicionário (`codigo` e `idade` como `int`)
4. `operacoes.restaurar_banco` faz `TRUNCATE` e reinsere os registros
5. Frontend mostra toast com a quantidade importada e recarrega Dashboard e Lista

---

## 8.1 Capturas de tela do sistema

### Dashboard
Visão geral com contadores, gráfico donut de distribuição por espécie e tabela paginada.

![Dashboard](docs/dashboard.png)

### Lista de animais
Tabela completa com busca, ordenação, paginação e botões de editar/excluir.

![Lista de animais](docs/lista-animais.png)

### Consulta por espécie
Consulta específica do Tema 4: exibe apenas os animais da espécie informada.

![Consulta por espécie](docs/consulta-especie.png)

---

## 9. Como rodar o sistema na sua máquina

Esta seção é um passo a passo para você clonar/copiar o projeto e conseguir rodar e testar tudo localmente.

### 9.1 Pré-requisitos

- **Python 3.12+** instalado (marque a opção "Add Python to PATH" na instalação)
- **PostgreSQL** instalado localmente **ou** acesso ao PostgreSQL que está na VM Ubuntu Server (`192.168.0.68`)
- **pgAdmin 4** (opcional, para inspecionar o banco)
- Navegador (Chrome, Edge, Firefox)
- Editor de texto (VS Code, Notepad++, etc.)

### 9.2 Passo a passo

**1. Copie a pasta do projeto para a sua máquina**

Você pode receber por zip, pendrive, OneDrive, etc. Coloque em um caminho sem espaços nem acentos de preferência, por exemplo:

```
C:\projetos\petcontrol
```

**2. Abra o terminal na pasta do projeto**

No Windows: clique com o botão direito na pasta → "Abrir no Terminal" (ou abra o PowerShell e use `cd C:\projetos\petcontrol`).

**3. Crie o ambiente virtual (venv)**

```powershell
python -m venv .venv
```

**4. Ative o ambiente virtual**

No PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Se o PowerShell bloquear a execução de scripts, rode antes:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

No CMD, o comando é:

```cmd
.venv\Scripts\activate.bat
```

Quando ativar, deve aparecer `(.venv)` no início da linha do terminal.

**5. Instale as dependências**

```powershell
pip install -r requirements.txt
```

Se o arquivo ainda estiver chamado `dependencias.txt`, use:

```powershell
pip install -r dependencias.txt
```

**6. Crie o arquivo `.env` na raiz do projeto**

Crie um arquivo chamado `.env` (sem nome antes do ponto) na mesma pasta do `app.py` (ou na raiz de `projeto/`, dependendo de onde você roda o `load_dotenv()` — o `load_dotenv()` procura do diretório atual para cima, então funciona em ambos).

Conteúdo:

```env
DB_HOST=192.168.0.68
DB_PORT=5432
DB_NAME=animais
DB_USER=postgres
DB_PASSWORD=sua_senha_aqui
```

- Se for usar o PostgreSQL da VM Ubuntu, mantenha o IP `192.168.0.68` (confira com `ip a` na VM).
- Se for usar um PostgreSQL instalado na sua própria máquina, troque para:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=animais
DB_USER=postgres
DB_PASSWORD=sua_senha_local
```

**7. Garanta que a database, o schema e a tabela existem**

No pgAdmin 4 (ou via `psql`), conecte ao PostgreSQL e execute:

```sql
CREATE DATABASE animais;
```

Depois, conectado à database `animais`:

```sql
CREATE SCHEMA animais;

CREATE TABLE animais.pet (
    codigo INTEGER PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    especie VARCHAR(50) NOT NULL,
    idade INTEGER NOT NULL CHECK (idade >= 0),
    tutor VARCHAR(100) NOT NULL
);

INSERT INTO animais.pet (codigo, nome, especie, idade, tutor) VALUES
(1, 'Rex', 'Cachorro', 3, 'João Silva'),
(2, 'Mimi', 'Gato', 2, 'Maria Souza'),
(3, 'Pipoca', 'Pássaro', 1, 'Ana Lima'),
(4, 'Bolota', 'Coelho', 4, 'Pedro Costa'),
(5, 'Nina', 'Cachorro', 5, 'Lucas Alves'),
(6, 'Thor', 'Cachorro', 2, 'Carla Mendes'),
(7, 'Luna', 'Gato', 3, 'Fernanda Rocha'),
(8, 'Bolinha', 'Hamster', 1, 'Rafael Nunes'),
(9, 'Kira', 'Gato', 4, 'Beatriz Castro'),
(10, 'Toby', 'Cachorro', 6, 'Marcos Pereira');
```

Ou simplesmente rode o `tables.sql` que já está no projeto (pelo pgAdmin: botão direito na database `animais` → Query Tool → abrir o arquivo → executar).

**8. Teste rápido da conexão (antes de subir o Flask)**

Dentro de `projeto/app`, com a venv ativa:

```powershell
python -c "from core.operacoes import listar_animais; print(listar_animais())"
```

Se aparecer a lista com os 10 animais, a conexão está OK. Se der erro:

- `could not connect to server` → confira o IP/porta no `.env` e se o PostgreSQL da VM está rodando e aceitando conexão externa.
- `password authentication failed` → senha errada no `.env`.
- `relation "animais.pet" does not exist` → faltou criar a tabela (passo 7).

**9. Suba o Flask**

Ainda dentro de `projeto/app`:

```powershell
python app.py
```

Deve aparecer algo como:

```
 * Serving Flask app 'app'
 * Debug mode: on
 * Running on http://127.0.0.1:5000
```

**10. Abra no navegador**

```
http://127.0.0.1:5000/
```

Você deve ver o Dashboard com os 10 animais, o gráfico donut e a paginação.

### 9.3 Roteiro de teste completo

Para validar todas as funcionalidades:

1. **Dashboard**: confira os contadores (Total, Cachorros, Gatos, Outras Espécies), o gráfico donut e a tabela "Últimos Animais Cadastrados" com paginação em 5 (ordem crescente).
2. **Cadastrar**: clique em **+ Novo Animal**, preencha (ex.: `codigo=11`, `nome=Mel`, `especie=Cachorro`, `idade=1`, `tutor=Juliana`) e salve. O animal deve aparecer no Dashboard e na aba Animais. Tente cadastrar de novo com o mesmo código: deve aparecer toast vermelho de duplicidade.
3. **Editar**: aba **Animais** → clique em `✎ Editar` em qualquer linha → altere o nome ou tutor → salve. O registro deve atualizar.
4. **Excluir**: aba **Animais** → clique em `🗑 Excluir` → confirme. O animal deve sumir.
5. **Ordenar**: na aba Animais, clique em **⇅ Ordenar** para alternar A-Z / Z-A por nome.
6. **Buscar**: digite no campo "Buscar por código ou nome..." para filtrar a tabela.
7. **Consulta por espécie**: aba **Consulta por Espécie** → digite `Cachorro` → clique em **Consultar**. Devem aparecer os cachorros cadastrados.
8. **Exportar**: clique em **⬇ Exportar**. O navegador baixa `animais.txt` com uma linha por animal no formato `codigo;nome;especie;idade;tutor`.
9. **Importar**: no pgAdmin, execute `TRUNCATE TABLE animais.pet;` (ou exclua alguns animais pela interface). Depois clique em **⬆ Importar**, selecione o `animais.txt` baixado. O sistema deve restaurar os registros e mostrar o toast com a quantidade importada.

### 9.4 Problemas comuns ao rodar

- **`No module named 'core'`**: você está rodando o `app.py` de fora da pasta `app/`. Entre na pasta `app/` e rode `python app.py`.
- **Tailwind não carrega (layout quebrado)**: o `<script src="https://cdn.tailwindcss.com">` exige internet no navegador.
- **CSS/JS não atualizam**: limpe o cache do navegador com `Ctrl+F5`.
- **Porta 5000 ocupada**: feche outro Flask que esteja rodando ou rode em outra porta com `app.run(debug=True, port=5001)`.
- **`Connection refused` no `/pets`**: o PostgreSQL da VM não está acessível; confira `listen_addresses = '*'` no `postgresql.conf`, a regra em `pg_hba.conf`, o firewall e o IP da VM.

---

## 10. Roteiro para a avaliação presencial

A avaliação é **individual** (8,0 pontos). Cada integrante deve saber explicar:

### Perguntas prováveis e respostas curtas

**1. Qual é a estrutura de um registro no seu sistema?**
É um dicionário com as chaves `codigo`, `nome`, `especie`, `idade`, `tutor`. No PostgreSQL isso vira uma linha na tabela `animais.pet`; no frontend, um objeto JavaScript.

**2. Onde você usa dicionários no Python?**
Em dois lugares: `DB_CONFIG` em `database.py` (configuração da conexão) e no retorno do `RealDictCursor` em `operacoes.py`, que devolve cada linha como dicionário — então `listar_animais()` retorna uma lista de dicionários.

**3. Como funciona a busca por espécie?**
A rota `GET /pets/especie/<especie>` chama `buscar_por_especie(especie)`, que executa `SELECT ... WHERE LOWER(especie) LIKE LOWER(%s) ORDER BY nome`. O `%` no parâmetro permite busca parcial; `LOWER` ignora maiúsculas/minúsculas.

**4. Como o sistema evita cadastro duplicado?**
Na rota `POST /pets`, antes de inserir, chamamos `operacoes.buscar_animal(codigo)`. Se retornar algo, devolvemos status 409 com `{"erro": "Já existe um animal com esse código."}`. O frontend verifica `resp.status === 409` e mostra um toast de erro.

**5. Por que o campo código fica desabilitado na edição?**
Porque o enunciado pede que a alteração preserve o identificador. No modal de edição, o input `codigo` fica `disabled`; a rota `PUT /pets/<codigo>` recebe o código pela URL e atualiza apenas `nome`, `especie`, `idade` e `tutor`.

**6. Como funciona a ordenação?**
Na aba Animais, o botão "Ordenar" alterna entre A-Z e Z-A. No JS, usamos `animais.sort((a, b) => a.nome.localeCompare(b.nome))` e invertemos com `b.nome.localeCompare(a.nome)` quando necessário. A variável `ordenacaoAscendente` controla o sentido.

**7. Como funciona o gráfico do Dashboard?**
É um gráfico donut feito em **SVG puro**, sem biblioteca externa. A função `renderChart()` agrupa os animais por espécie, calcula a proporção de cada uma e desenha círculos com `stroke-dasharray` e `stroke-dashoffset`. A legenda e o tooltip são gerados dinamicamente no JS.

**8. Como funciona a paginação?**
Há dois estados: `dashPaginaAtual`/`dashPorPagina` (dashboard, padrão 5) e `paginaAtual`/`porPagina` (lista, padrão 10). A função de renderização fatia a lista com `slice(inicio, fim)` e atualiza o contador ("1-5 de 10") e os botões `« ‹ › »`, que ficam desabilitados quando não há página anterior/próxima.

**9. Como funciona o Exportar?**
`GET /pets/exportar` percorre `operacoes.listar_animais()` e monta uma string com uma linha por registro, campos separados por `;`. Retorna como `send_file(..., download_name="animais.txt")`. O navegador baixa o arquivo.

**10. Como funciona o Importar?**
O usuário seleciona um `.txt`; o JS envia via `FormData` para `POST /pets/importar`. O Flask lê o arquivo, quebra cada linha por `;`, converte `codigo` e `idade` para `int`, monta uma lista de dicionários e chama `operacoes.restaurar_banco(animais)`, que faz `TRUNCATE TABLE animais.pet` e reinsere tudo em uma transação.

**11. Onde fica a persistência principal?**
No PostgreSQL (database `animais`, schema `animais`, tabela `pet`). O `.txt` é usado como backup/restauração, conforme validado com a professora.

**12. Qual a diferença entre o seu modelo e o modelo de lista + arquivo `.txt` da aula?**
Na aula, a lista de dicionários ficava em memória e o `.txt` era a persistência. No projeto, a lista de dicionários continua existindo (no retorno do `RealDictCursor` e no array `animais` do JS), mas a persistência oficial é o PostgreSQL; o `.txt` é backup. O enunciado não proíbe banco de dados nem interface gráfica — apenas não os exige.

**13. O que acontece se o PostgreSQL estiver fora do ar?**
As rotas que acessam o banco lançam exceção (`psycopg2.OperationalError`) e o Flask retorna 500. O frontend mostraria erro no console e os dados não carregariam.

**14. Por que usar `RealDictCursor`?**
Para que cada linha do `SELECT` venha como dicionário (com nomes de coluna como chaves), em vez de tupla. Isso facilita a conversão para JSON e atende à estrutura de dicionários exigida.

**15. Por que usar `jsonify`?**
Para converter estruturas Python (listas/dicionários) em JSON, que é o formato que o JavaScript do frontend consome via `fetch()`.
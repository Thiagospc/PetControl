from flask import Flask, render_template,  request, jsonify, send_file
from core import operacoes
import io

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/pets', methods=['GET'])
def listar_pets():
    return jsonify(operacoes.listar_animais())

@app.route('/pets', methods=['POST'])
def inserir_pet():
    dados = request.get_json()
    codigo = int(dados['codigo'])

    if operacoes.buscar_animal(codigo):
        return jsonify({'erro': 'Já existe um animal com esse código.'}), 409

    operacoes.inserir_animal(
        codigo,
        dados['nome'],
        dados['especie'],
        int(dados['idade']),
        dados['tutor'],
    )

    return jsonify({'ok': True}), 201

@app.route('/pets/<int:codigo>', methods=['GET'])
def buscar_pet(codigo):
    animal = operacoes.buscar_animal(codigo)
    if not animal:
        return jsonify({'erro': 'Animal não encontrado.'}), 404
    return jsonify(animal)

@app.route('/pets/<int:codigo>', methods=['PUT'])
def atualizar_pet(codigo):
    dados = request.get_json()
    atualizado = operacoes.atualizar_animal(
        codigo,
        dados['nome'],
        dados['especie'],
        int(dados['idade']),
        dados['tutor'],
    )
    if not atualizado:
        return jsonify({'erro': 'Animal não encontrado.'}), 404
    return jsonify({'ok': True})

@app.route('/pets/<int:codigo>', methods=['DELETE'])
def excluir_pet(codigo):
    excluido = operacoes.excluir_animal(codigo)
    if not excluido:
        return jsonify({'erro': 'Animal não encontrado.'}), 404
    return jsonify({'ok': True})

@app.route('/pets/especie/<especie>', methods=['GET'])
def pets_por_especie(especie):
    return jsonify(operacoes.buscar_por_especie(especie))

@app.route('/pets/exportar', methods=['GET'])
def exportar_pets():
    conteudo = ""
    for a in operacoes.listar_animais():
        conteudo += f"{a['codigo']};{a['nome']};{a['especie']};{a['idade']};{a['tutor']}\n"
    return send_file(
        io.BytesIO(conteudo.encode("utf-8")),
        mimetype="text/plain",
        as_attachment=True,
        download_name="animais.txt"
    )

@app.route('/pets/importar', methods=['POST'])
def importar_pets():
    arquivo = request.files.get('arquivo')
    if not arquivo:
        return jsonify({'erro': 'Nenhum arquivo enviado.'}), 400
    animais = []
    for linha in arquivo.read().decode("utf-8").splitlines():
        linha = linha.strip()
        if not linha:
            continue
        campos = linha.split(";")
        if len(campos) != 5:
            continue
        animais.append({
            "codigo": int(campos[0]),
            "nome": campos[1],
            "especie": campos[2],
            "idade": int(campos[3]),
            "tutor": campos[4],
        })
    operacoes.restaurar_banco(animais)
    return jsonify({'ok': True, 'importados': len(animais)})

if __name__ == '__main__':
    app.run(debug=True)

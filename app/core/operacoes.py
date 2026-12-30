from psycopg2.extras import RealDictCursor
from core.database import conectar

def listar_animais():
    with conectar() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT codigo, nome, especie, idade, tutor FROM animais.pet ORDER BY codigo")
            return cur.fetchall()


def buscar_animal(codigo):
    with conectar() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                "SELECT codigo, nome, especie, idade, tutor FROM animais.pet WHERE codigo = %s",
                (codigo,),
            )
            return cur.fetchone()


def buscar_por_especie(especie):
    with conectar() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                "SELECT codigo, nome, especie, idade, tutor FROM animais.pet WHERE LOWER(especie) LIKE LOWER(%s) ORDER BY nome",
                (f"%{especie}%",),
            )
            return cur.fetchall()


def inserir_animal(codigo, nome, especie, idade, tutor):
    with conectar() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO animais.pet (codigo, nome, especie, idade, tutor) VALUES (%s, %s, %s, %s, %s)",
                (codigo, nome, especie, idade, tutor),
            )
            conn.commit()
    return True


def atualizar_animal(codigo, nome, especie, idade, tutor):
    with conectar() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE animais.pet SET nome = %s, especie = %s, idade = %s, tutor = %s WHERE codigo = %s",
                (nome, especie, idade, tutor, codigo),
            )
            conn.commit()
            return cur.rowcount > 0


def excluir_animal(codigo):
    with conectar() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM animais.pet WHERE codigo = %s", (codigo,))
            conn.commit()
            return cur.rowcount > 0

def exportar_txt(caminho="animais.txt"):
    animais = listar_animais()
    with open(caminho, "w", encoding="utf-8") as f:
        for a in animais:
            f.write(f"{a['codigo']};{a['nome']};{a['especie']};{a['idade']};{a['tutor']}\n")
    return caminho

def importar_txt(caminho="animais.txt"):
    animais = []
    with open(caminho, "r", encoding="utf-8") as f:
        for linha in f:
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
    return animais

def restaurar_banco(animais):
    with conectar() as conn:
        with conn.cursor() as cur:
            cur.execute("TRUNCATE TABLE animais.pet")
            for a in animais:
                cur.execute(
                    "INSERT INTO animais.pet (codigo, nome, especie, idade, tutor) VALUES (%s, %s, %s, %s, %s)",
                    (a["codigo"], a["nome"], a["especie"], a["idade"], a["tutor"]),
                )
            conn.commit()
    return True
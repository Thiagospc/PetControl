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
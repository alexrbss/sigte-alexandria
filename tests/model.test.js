import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  validate,
  deletionError,
  occupancy,
  escapeHtml,
  csvCell,
} from "../model.js";
const db = () => structuredClone(seed),
  today = "2026-09-22";
test("cadastros iniciais são válidos", () => {
  for (const kind of Object.keys(seed))
    for (const item of seed[kind])
      assert.deepEqual(
        validate(kind, item, seed, today),
        {},
        `${kind}: ${item.nome}`,
      );
});
test("campos obrigatórios e telefone invalidam cadastro", () => {
  const errors = validate(
    "alunos",
    { nome: "a", situacao: "Ativo" },
    db(),
    today,
  );
  for (const key of [
    "nome",
    "telefone",
    "matricula",
    "escola",
    "turno",
    "responsavel",
  ])
    assert.ok(errors[key]);
});
test("matrícula duplicada é rejeitada, edição própria é permitida", () => {
  const data = db(),
    aluno = { ...data.alunos[0], id: "new" };
  assert.ok(validate("alunos", aluno, data, today).matricula);
  assert.deepEqual(validate("alunos", data.alunos[0], data, today), {});
});
test("lotação bloqueia aluno adicional e permite editar aluno já alocado", () => {
  const data = db();
  data.veiculos[0].capacidade = 3;
  assert.equal(occupancy(data, "r1"), 3);
  assert.ok(
    validate(
      "alunos",
      { ...data.alunos[0], id: "new", matricula: "999" },
      data,
      today,
    ).rota,
  );
  assert.equal(validate("alunos", data.alunos[0], data, today).rota, undefined);
});
test("aluno inativo não consome lugar", () => {
  const data = db();
  data.alunos[0].situacao = "Inativo";
  assert.equal(occupancy(data, "r1"), 2);
});
test("rota requer ponto de embarque e referência válida", () => {
  const data = db();
  assert.ok(
    validate("alunos", { ...data.alunos[0], ponto: "" }, data, today).ponto,
  );
  assert.ok(
    validate("alunos", { ...data.alunos[0], rota: "missing" }, data, today)
      .rota,
  );
});
test("CNH vencida, duplicada e categoria inválida são bloqueadas", () => {
  const data = db();
  const errors = validate(
    "motoristas",
    {
      ...data.motoristas[0],
      id: "new",
      categoria: "B",
      validade: "2020-01-01",
    },
    data,
    today,
  );
  assert.ok(errors.cnh);
  assert.ok(errors.categoria);
  assert.ok(errors.validade);
});
test("placa repetida e capacidade inválida são rejeitadas", () => {
  const data = db();
  const errors = validate(
    "veiculos",
    { ...data.veiculos[0], id: "new", capacidade: 1.5 },
    data,
    today,
  );
  assert.ok(errors.placa);
  assert.ok(errors.capacidade);
});
test("redução de capacidade não pode deixar alunos sem lugar", () => {
  const data = db();
  assert.ok(
    validate("veiculos", { ...data.veiculos[0], capacidade: 2 }, data, today)
      .capacidade,
  );
});
test("motorista e veículo não podem ter duas rotas no mesmo horário", () => {
  const data = db();
  const errors = validate(
    "rotas",
    { ...data.rotas[0], id: "new" },
    data,
    today,
  );
  assert.ok(errors.motorista);
  assert.ok(errors.veiculo);
});
test("rota não pode receber motorista afastado ou veículo em manutenção", () => {
  const data = db();
  data.veiculos[0].situacao = "Manutenção";
  data.motoristas[0].situacao = "Afastado";
  const errors = validate("rotas", data.rotas[0], data, today);
  assert.ok(errors.motorista);
  assert.ok(errors.veiculo);
});
test("indisponibilidade exige realocação de rotas", () => {
  const data = db();
  assert.ok(
    validate(
      "motoristas",
      { ...data.motoristas[0], situacao: "Em folga" },
      data,
      today,
    ).situacao,
  );
  assert.ok(
    validate(
      "veiculos",
      { ...data.veiculos[0], situacao: "Manutenção" },
      data,
      today,
    ).situacao,
  );
});
test("exclusão de vínculos protege integridade dos cadastros", () => {
  const data = db();
  assert.ok(deletionError("rotas", "r1", data));
  assert.ok(deletionError("motoristas", "m1", data));
  assert.ok(deletionError("veiculos", "v1", data));
  assert.equal(deletionError("alunos", "a1", data), "");
  assert.equal(deletionError("motoristas", "m6", data), "");
});
test("texto de usuário é escapado e CSV não executa fórmulas", () => {
  assert.equal(
    escapeHtml('<img onerror="x">'),
    "&lt;img onerror=&quot;x&quot;&gt;",
  );
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
  assert.equal(csvCell('a"b'), '"a""b"');
});

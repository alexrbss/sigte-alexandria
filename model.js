export const DEMO_EMAIL = "gestor@sigte.demo";
export const DEMO_PASSWORD = "Alexandria123!";
export const seed = {
  alunos: [
    {
      id: "a1",
      nome: "João da Silva Costa",
      matricula: "2025-0189",
      escola: "E. E. Dr. José Fernandes",
      turno: "Matutino",
      rota: "r1",
      ponto: "Praça Central",
      responsavel: "Marcos Costa",
      telefone: "84988231102",
      situacao: "Ativo",
    },
    {
      id: "a2",
      nome: "Maria Clara Fernandes",
      matricula: "2025-0412",
      escola: "E. M. 1º de Maio",
      turno: "Vespertino",
      rota: "r2",
      ponto: "Sítio Boa Vista",
      responsavel: "Sueli Fernandes",
      telefone: "84991045541",
      situacao: "Ativo",
    },
    {
      id: "a3",
      nome: "Pedro Henrique Oliveira",
      matricula: "2025-0899",
      escola: "Colégio Agrícola",
      turno: "Integral",
      rota: "",
      ponto: "",
      responsavel: "Roberto Oliveira",
      telefone: "84987112099",
      situacao: "Pendente",
    },
    {
      id: "a4",
      nome: "Ana Beatriz de Souza",
      matricula: "2025-0044",
      escola: "E. E. Dr. José Fernandes",
      turno: "Matutino",
      rota: "r3",
      ponto: "Posto de Saúde Rural",
      responsavel: "Camila Souza",
      telefone: "84996508821",
      situacao: "Ativo",
    },
    {
      id: "a5",
      nome: "Lucas Gabriel Mendes",
      matricula: "2025-0321",
      escola: "E. M. 1º de Maio",
      turno: "Vespertino",
      rota: "r1",
      ponto: "Capela São João",
      responsavel: "Damião Mendes",
      telefone: "84981147700",
      situacao: "Ativo",
    },
    {
      id: "a6",
      nome: "Beatriz Lima da Silveira",
      matricula: "2024-1188",
      escola: "Colégio Agrícola",
      turno: "Noturno",
      rota: "",
      ponto: "",
      responsavel: "Renata Lima",
      telefone: "84994021200",
      situacao: "Inativo",
    },
    {
      id: "a7",
      nome: "Francisco Natanael Souza",
      matricula: "2025-0551",
      escola: "E. E. Padre Dantas",
      turno: "Matutino",
      rota: "r2",
      ponto: "Terminal Provisório",
      responsavel: "Antônio Natanael",
      telefone: "84988443322",
      situacao: "Ativo",
    },
    {
      id: "a8",
      nome: "Eduarda Nogueira Maia",
      matricula: "2025-0610",
      escola: "E. E. Dr. José Fernandes",
      turno: "Vespertino",
      rota: "",
      ponto: "KM 14 · Estrada Rural",
      responsavel: "Lúcia Nogueira",
      telefone: "84991990012",
      situacao: "Pendente",
    },
    {
      id: "a9",
      nome: "Rafael Santos Lima",
      matricula: "2025-0611",
      escola: "E. M. 1º de Maio",
      turno: "Matutino",
      rota: "r1",
      ponto: "Praça Central",
      responsavel: "Helena Lima",
      telefone: "84991112222",
      situacao: "Ativo",
    },
  ],
  motoristas: [
    {
      id: "m1",
      nome: "Carlos Silva",
      telefone: "84988231102",
      cnh: "04928192019",
      categoria: "D",
      validade: "2028-10-19",
      situacao: "Em rota",
    },
    {
      id: "m2",
      nome: "Roberto Alves",
      telefone: "84991429831",
      cnh: "01284920481",
      categoria: "D",
      validade: "2028-11-22",
      situacao: "Disponível",
    },
    {
      id: "m3",
      nome: "Maria Antonieta Guedes",
      telefone: "84980770001",
      cnh: "09482910394",
      categoria: "E",
      validade: "2028-06-04",
      situacao: "Em rota",
    },
    {
      id: "m4",
      nome: "Francisco Bento de Lima",
      telefone: "84996503210",
      cnh: "03948192003",
      categoria: "D",
      validade: "2028-08-15",
      situacao: "Em folga",
    },
    {
      id: "m5",
      nome: "José Raimundo de Oliveira",
      telefone: "84984018832",
      cnh: "05839201948",
      categoria: "E",
      validade: "2028-12-05",
      situacao: "Disponível",
    },
    {
      id: "m6",
      nome: "Antônio Pereira Paiva",
      telefone: "84981182041",
      cnh: "08192038102",
      categoria: "D",
      validade: "2028-11-22",
      situacao: "Afastado",
    },
  ],
  veiculos: [
    {
      id: "v1",
      nome: "Ônibus Escolar 03",
      placa: "ABC1D23",
      capacidade: 44,
      situacao: "Disponível",
    },
    {
      id: "v2",
      nome: "Van Escolar 01",
      placa: "DEF4G56",
      capacidade: 16,
      situacao: "Disponível",
    },
    {
      id: "v3",
      nome: "Micro-ônibus 02",
      placa: "HIJ7K89",
      capacidade: 25,
      situacao: "Disponível",
    },
  ],
  rotas: [
    {
      id: "r1",
      nome: "Rota 04 — Sítio A",
      horario: "11:30",
      motorista: "m1",
      veiculo: "v1",
      situacao: "Programada",
    },
    {
      id: "r2",
      nome: "Rota 02 — Centro",
      horario: "12:15",
      motorista: "m3",
      veiculo: "v2",
      situacao: "Em andamento",
    },
    {
      id: "r3",
      nome: "Rota 07 — Zona Sul",
      horario: "12:30",
      motorista: "m2",
      veiculo: "v3",
      situacao: "Concluída",
    },
  ],
};
export const statuses = {
  alunos: ["Ativo", "Pendente", "Inativo"],
  motoristas: ["Disponível", "Em rota", "Em folga", "Afastado"],
  veiculos: ["Disponível", "Manutenção"],
  rotas: ["Programada", "Em andamento", "Concluída"],
};
export const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const occupancy = (db, id, exclude) =>
  db.alunos.filter(
    (a) => a.id !== exclude && a.rota === id && a.situacao !== "Inativo",
  ).length;
export function validate(kind, value, db, today = localDate()) {
  const errors = {};
  if (!value.nome?.trim() || value.nome.trim().length < 3)
    errors.nome = "Informe um nome com pelo menos 3 caracteres.";
  if (!statuses[kind]?.includes(value.situacao))
    errors.situacao = "Selecione uma situação válida.";
  if (
    ["alunos", "motoristas"].includes(kind) &&
    !/^\d{10,11}$/.test(value.telefone || "")
  )
    errors.telefone = "Informe o DDD e o telefone (10 ou 11 dígitos).";
  if (kind === "alunos") {
    for (const field of ["matricula", "escola", "responsavel"])
      if (!value[field]?.trim()) errors[field] = "Preencha este campo.";
    if (
      !["Matutino", "Vespertino", "Integral", "Noturno"].includes(value.turno)
    )
      errors.turno = "Selecione um turno.";
    if (
      db.alunos.some(
        (a) =>
          a.id !== value.id &&
          a.matricula.toLowerCase() === value.matricula?.toLowerCase(),
      )
    )
      errors.matricula = "Matrícula já cadastrada.";
    if (value.rota) {
      const route = db.rotas.find((r) => r.id === value.rota);
      const vehicle = db.veiculos.find((v) => v.id === route?.veiculo);
      if (!route) errors.rota = "Selecione uma rota existente.";
      if (!value.ponto?.trim()) errors.ponto = "Informe o ponto de embarque.";
      if (
        value.situacao !== "Inativo" &&
        vehicle &&
        occupancy(db, value.rota, value.id) >= Number(vehicle.capacidade)
      )
        errors.rota = "A rota está com a capacidade máxima.";
    }
  }
  if (kind === "motoristas") {
    if (!/^\d{11}$/.test(value.cnh || ""))
      errors.cnh = "A CNH deve conter 11 dígitos.";
    if (db.motoristas.some((m) => m.id !== value.id && m.cnh === value.cnh))
      errors.cnh = "CNH já cadastrada.";
    if (!["D", "E"].includes(value.categoria))
      errors.categoria = "Selecione a categoria D ou E.";
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(value.validade || "") ||
      Number.isNaN(Date.parse(value.validade)) ||
      value.validade < today
    )
      errors.validade = "Informe uma validade atual ou futura.";
    if (
      ["Afastado", "Em folga"].includes(value.situacao) &&
      db.rotas.some(
        (r) => r.motorista === value.id && r.situacao !== "Concluída",
      )
    )
      errors.situacao =
        "Realoque ou conclua as rotas deste motorista antes de torná-lo indisponível.";
  }
  if (kind === "veiculos") {
    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(value.placa || ""))
      errors.placa = "Informe uma placa válida, sem hífen.";
    if (db.veiculos.some((v) => v.id !== value.id && v.placa === value.placa))
      errors.placa = "Placa já cadastrada.";
    if (
      !Number.isInteger(Number(value.capacidade)) ||
      value.capacidade < 1 ||
      value.capacidade > 80
    )
      errors.capacidade = "Informe de 1 a 80 lugares.";
    if (
      db.rotas.some(
        (r) =>
          r.veiculo === value.id &&
          occupancy(db, r.id) > Number(value.capacidade),
      )
    )
      errors.capacidade = "Capacidade inferior aos alunos já alocados.";
    if (
      value.situacao === "Manutenção" &&
      db.rotas.some((r) => r.veiculo === value.id && r.situacao !== "Concluída")
    )
      errors.situacao =
        "Realoque ou conclua as rotas deste veículo antes da manutenção.";
  }
  if (kind === "rotas") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value.horario || ""))
      errors.horario = "Informe um horário válido.";
    const vehicle = db.veiculos.find((v) => v.id === value.veiculo);
    const driver = db.motoristas.find((m) => m.id === value.motorista);
    if (!vehicle) errors.veiculo = "Selecione um veículo.";
    else if (vehicle.situacao === "Manutenção")
      errors.veiculo = "Veículo em manutenção.";
    if (!driver) errors.motorista = "Selecione um motorista.";
    else if (
      ["Afastado", "Em folga"].includes(driver.situacao) ||
      driver.validade < today
    )
      errors.motorista = "Motorista indisponível ou com CNH vencida.";
    for (const field of ["motorista", "veiculo"])
      if (
        value.situacao !== "Concluída" &&
        db.rotas.some(
          (r) =>
            r.id !== value.id &&
            r.horario === value.horario &&
            r[field] === value[field] &&
            r.situacao !== "Concluída",
        )
      )
        errors[field] = "Já alocado neste horário.";
    if (vehicle && occupancy(db, value.id) > Number(vehicle.capacidade))
      errors.veiculo = "Capacidade insuficiente para os alunos da rota.";
  }
  return errors;
}
export function deletionError(kind, id, db) {
  if (kind === "rotas" && db.alunos.some((a) => a.rota === id))
    return "Realoque os alunos antes de excluir esta rota.";
  if (kind === "motoristas" && db.rotas.some((r) => r.motorista === id))
    return "Realoque as rotas antes de excluir este motorista.";
  if (kind === "veiculos" && db.rotas.some((r) => r.veiculo === id))
    return "Realoque as rotas antes de excluir este veículo.";
  return "";
}
export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+@\-\t\r\n]/.test(text.trimStart())) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

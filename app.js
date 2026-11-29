import { configured, beginLogin, finishLogin, signOut } from './auth.js';
import { chatPage, mountChat, connectChat, disconnectChat } from './chat.js';
import { profilePage, mountProfile } from './profile.js';
import {
  seed,
  statuses,
  validate,
  deletionError,
  escapeHtml as esc,
  csvCell,
  occupancy,
  localDate,
} from "./model.js";
const app = document.querySelector("#app");
const STORAGE = "sigte.alexandria.demo.v1",
  SESSION = "sigte.alexandria.session.v1";
let db = structuredClone(seed),
  signedIn = false,
  storageWarning = "";
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE));
  if (saved && Object.keys(seed).every((k) => Array.isArray(saved[k])))
    db = saved;
  sessionStorage.removeItem(SESSION);
} catch {
  storageWarning =
    "O armazenamento está indisponível. Os dados desta sessão podem não ser mantidos.";
}
let search = "",
  filter = "",
  school = "",
  shift = "",
  routeFilter = "",
  page = 1,
  menuOpen = false,
  toastTimer;
const labels = {
  dashboard: "Dashboard",
  alunos: "Alunos",
  motoristas: "Motoristas",
  veiculos: "Veículos",
  rotas: "Rotas",
  chat: "Chat com IA",
  profile: "Meu perfil",
  configuracoes: "Configurações",
};
const singular = {
  alunos: "Aluno",
  motoristas: "Motorista",
  veiculos: "Veículo",
  rotas: "Rota",
};
const descriptions = {
  alunos:
    "Gerencie estudantes, escolas e rotas de transporte escolar municipal.",
  motoristas: "Controle de condutores, documentação e escalas de rota.",
  veiculos: "Acompanhe a frota e a disponibilidade do transporte escolar.",
  rotas: "Organize os trajetos, horários e a operação do dia.",
};
const paths = {
  bus: "M4 16V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11M4 11h16M7 17h.01M17 17h.01M6 21v-2h12v2M4 16v3h16v-3M8 3v8m8-8v8",
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  alunos:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  motoristas: "M20 21v-2a7 7 0 0 0-14 0v2M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  rotas: "M6 6h9a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8m-3-19v6m-3-3h6M18 18l3 3-3 3",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  chat: "M4 4h16v12H8l-4 4V4",
  profile: "M20 21v-2a7 7 0 0 0-14 0v2M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  logout: "M9 3H3v18h6m6-14 5 5-5 5M8 12h12",
  configuracoes:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
  plus: "M12 5v14M5 12h14",
  arrow: "M5 12h14m-5-5 5 5-5 5",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  edit: "m15 4 5 5M3 21l5-1L21 7a2 2 0 0 0-5-5L3 15z",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  close: "M6 6l12 12M6 18 18 6",
  mail: "M3 5h18v14H3zM3 5l9 8 9-8",
  lock: "M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4",
  alert: "M12 3 2 21h20L12 3M12 9v5m0 3h.01",
  check: "m5 12 4 4L19 6",
  menu: "M3 5h18M3 12h18M3 19h18",
  calendar: "M4 5h16v16H4zM8 2v6m8-6v6M4 10h16",
  chevron: "m9 5 7 7-7 7",
  shield: "M12 3 3 6v6c0 5 9 10 9 10s9-5 9-10V6zM8 12l3 3 5-6",
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name === "veiculos" ? "bus" : name] || paths.bus}"/></svg>`;
}
function current() {
  return location.hash.slice(1).split("?")[0] || "dashboard";
}
function notify(text) {
  clearTimeout(toastTimer);
  const el = document.querySelector("#toast");
  el.textContent = text;
  el.classList.add("show");
  toastTimer = setTimeout(() => el.classList.remove("show"), 4500);
}
function persist(next) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(next));
    db = next;
    return true;
  } catch {
    notify(
      "Não foi possível salvar. Verifique o espaço e a permissão de armazenamento do navegador.",
    );
    return false;
  }
}
const initials = (name) =>
  esc(
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0])
      .join(""),
  );
function person(name, detail = "") {
  return `<div class="person"><span class="avatar">${initials(name)}</span><span><strong>${esc(name)}</strong>${detail ? `<small>${esc(detail)}</small>` : ""}</span></div>`;
}
function badge(text) {
  const tone = [
    "Ativo",
    "Disponível",
    "Concluída",
    "Em rota",
    "Regular",
  ].includes(text)
    ? "green"
    : ["Pendente", "Programada", "Manutenção"].includes(text)
      ? "amber"
      : ["Em andamento"].includes(text)
        ? "blue"
        : text === "Vencida"
          ? "red"
          : "gray";
  return `<span class="badge ${tone}"><i></i>${esc(text)}</span>`;
}
const findName = (kind, id) =>
  db[kind].find((r) => r.id === id)?.nome || "Não alocado";
function card(label, value, detail, name, tone = "blue") {
  return `<article class="stat"><div class="stat-top"><span>${label}</span><span class="icon-tile ${tone}">${icon(name)}</span></div><strong>${value}</strong><small>${detail}</small></article>`;
}
function stats(kind) {
  if (kind === "alunos") {
    const assigned = db.alunos.filter(
      (a) => a.rota && a.situacao !== "Inativo",
    ).length;
    return (
      card(
        "Total de alunos",
        db.alunos.length,
        "Estudantes cadastrados",
        "alunos",
      ) +
      card(
        "Rota alocada",
        assigned,
        "Com transporte definido",
        "bus",
        "green",
      ) +
      card(
        "Sem rota definida",
        db.alunos.filter((a) => !a.rota && a.situacao !== "Inativo").length,
        "Aguardando alocação",
        "alert",
        "amber",
      ) +
      card(
        "Alunos ativos",
        db.alunos.filter((a) => a.situacao === "Ativo").length,
        "Cadastros em atividade",
        "check",
      )
    );
  }
  if (kind === "motoristas")
    return (
      card(
        "Total de motoristas",
        db.motoristas.length,
        "Condutores cadastrados",
        "motoristas",
      ) +
      card(
        "Motoristas em rota",
        db.motoristas.filter((m) => m.situacao === "Em rota").length,
        "Em transporte escolar",
        "bus",
        "green",
      ) +
      card(
        "CNHs vencidas / 30 dias",
        expiring().length,
        "Verifique a documentação",
        "alert",
        "amber",
      ) +
      card(
        "Veículos vinculados",
        new Set(db.rotas.map((r) => r.veiculo)).size,
        "Frota alocada às rotas",
        "veiculos",
      )
    );
  if (kind === "veiculos")
    return (
      card(
        "Total da frota",
        db.veiculos.length,
        "Veículos cadastrados",
        "bus",
      ) +
      card(
        "Disponíveis",
        db.veiculos.filter((v) => v.situacao === "Disponível").length,
        "Prontos para operação",
        "check",
        "green",
      ) +
      card(
        "Em manutenção",
        db.veiculos.filter((v) => v.situacao === "Manutenção").length,
        "Fora de operação",
        "alert",
        "amber",
      ) +
      card(
        "Total de lugares",
        db.veiculos.reduce((s, v) => s + Number(v.capacidade), 0),
        "Capacidade da frota",
        "alunos",
      )
    );
  return (
    card("Total de rotas", db.rotas.length, "Trajetos cadastrados", "rotas") +
    card(
      "Em andamento",
      db.rotas.filter((r) => r.situacao === "Em andamento").length,
      "Atualização manual",
      "bus",
    ) +
    card(
      "Concluídas",
      db.rotas.filter((r) => r.situacao === "Concluída").length,
      "Trajetos finalizados",
      "check",
      "green",
    ) +
    card(
      "Programadas",
      db.rotas.filter((r) => r.situacao === "Programada").length,
      "Próximas saídas",
      "calendar",
      "amber",
    )
  );
}
function expiring() {
  const limit = new Date();
  limit.setDate(limit.getDate() + 30);
  return db.motoristas.filter(
    (m) => m.validade <= limit.toISOString().slice(0, 10),
  );
}
let loginError = "";
function login() {
  app.innerHTML = `<main class="login-page"><section class="login-card"><div class="brand-icon">${icon("bus")}</div><h1>SIGTE Alexandria</h1><p>Sistema Integrado de Gestão do<br>Transporte Escolar</p><p id="login-error" class="error" role="alert">${esc(loginError)}</p><button class="primary login-submit" data-action="cognito-login" ${configured() ? '' : 'disabled'}>Entrar com sua conta ${icon("arrow")}</button><div class="demo-login"><b>${configured() ? 'Acesso seguro' : 'Configuração em andamento'}</b><span>${configured() ? 'Você será direcionado para a página de autenticação.' : 'O login estará disponível após a configuração do ambiente.'}</span></div></section><footer>PREFEITURA MUNICIPAL DE ALEXANDRIA/RN<span>Projeto acadêmico · Use apenas dados fictícios</span></footer></main>`;
}
function render() {
  if (!signedIn) {
    login();
    return;
  }
  const kind = current();
  document.title = `${labels[kind] || "Página não encontrada"} · SIGTE Alexandria`;
  app.innerHTML = `<div class="shell"><aside class="sidebar ${menuOpen ? "open" : ""}"><a class="brand" href="#dashboard">SIGTE<br>Alexandria<small>Gestão de Transporte</small></a><span class="nav-label">PRINCIPAL</span><nav aria-label="Navegação principal">${Object.entries(
    labels,
  )
    .filter(([key]) => key !== "configuracoes")
    .map(
      ([key, label]) =>
        `<a href="#${key}" ${kind === key ? 'aria-current="page"' : ""}>${icon(key)}${label}</a>`,
    )
    .join(
      "",
    )}</nav><div class="sidebar-bottom"><button class="primary" data-action="new-route">${icon("plus")} Nova Rota</button><div class="sidebar-divider"></div><a href="#configuracoes" ${kind === "configuracoes" ? 'aria-current="page"' : ""}>${icon("configuracoes")}Configurações</a><button class="nav-button" data-action="logout">${icon("logout")}Sair</button><div class="sidebar-foot"><span class="mini-logo">A</span><span>Alexandria / RN<small>Transporte escolar municipal</small></span></div></div></aside>${menuOpen ? '<button class="menu-overlay" data-action="menu" aria-label="Fechar menu"></button>' : ""}<div class="workspace"><header class="topbar"><button class="icon-button mobile-menu" data-action="menu" aria-label="Abrir menu" aria-expanded="${menuOpen}">${icon("menu")}</button><form id="global-search" class="global-search">${icon("search")}<input name="query" aria-label="Buscar em todo o sistema" placeholder="Buscar no sistema..."><kbd>↵</kbd></form><div class="topbar-right"><span class="demo-tag">Demonstração</span><button class="icon-button notification" data-action="notifications" aria-label="Ver notificações">${icon("bell")}${expiring().length ? "<i></i>" : ""}</button><span class="topbar-divider"></span><a class="profile" href="#profile"><span class="avatar">GA</span><span>Gestor Alexandria<small>Administrador</small></span></a></div></header><main id="main" tabindex="-1">${storageWarning ? `<div class="notice">${esc(storageWarning)}</div>` : ""}${kind === "profile" ? profilePage() : kind === "chat" ? chatPage() : kind === "dashboard" ? dashboard() : kind === "configuracoes" ? settings() : singular[kind] ? listing(kind) : '<section class="panel empty"><h1>Página não encontrada</h1><p>Este endereço não existe no SIGTE.</p><a class="primary" href="#dashboard">Voltar ao painel</a></section>'}</main><footer class="app-footer">SIGTE Alexandria <span>Projeto acadêmico · Dados fictícios salvos neste navegador</span><span>Gestão de Transporte Escolar</span></footer></div></div>`;
  bindFilters();
  mountChat();
  mountProfile();
}
function dashboard() {
  const pending = db.alunos.filter(
    (a) => !a.rota && a.situacao !== "Inativo",
  ).length;
  const counts = ["Programada", "Em andamento", "Concluída"].map(
    (s) => db.rotas.filter((r) => r.situacao === s).length,
  );
  const percentage = db.rotas.length
    ? Math.round((counts[2] / db.rotas.length) * 100)
    : 0;
  return `<div class="page-heading"><div><div class="eyebrow">GESTÃO DO TRANSPORTE ESCOLAR</div><h1>Visão Geral</h1><p>Bem-vindo de volta. Acompanhe a operação do município.</p></div><span class="date-label">${icon("calendar")}${new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(new Date())}</span></div>${pending ? `<div class="notice amber"><span class="icon-tile amber">${icon("alert")}</span><div><strong>Atenção à alocação de alunos</strong><p>${pending} estudantes aguardam uma rota. Organize os trajetos para garantir o transporte.</p></div><a href="#alunos" class="small-button">Ver alunos ${icon("arrow")}</a></div>` : ""}<section class="stats">${card("Total de alunos", db.alunos.length, "Estudantes cadastrados", "alunos")}${card("Total de motoristas", db.motoristas.length, "Condutores cadastrados", "motoristas")}${card("Total de veículos", db.veiculos.length, "Veículos na frota", "bus")}${card("Rotas cadastradas", db.rotas.length, "Trajetos da operação", "rotas")}</section><section class="panel operation"><div class="section-heading"><h2>Operação de Hoje</h2><span class="subtle">Atualizada pelos cadastros</span></div><div class="operation-grid">${counts.map((n, i) => `<a href="#rotas" class="operation-card ${["amber", "blue", "green"][i]}"><strong>${n}</strong><span><i></i>${["Programadas", "Em andamento", "Concluídas"][i]}</span>${icon(["calendar", "bus", "check"][i])}</a>`).join("")}</div><div class="progress-label"><span>Progresso do dia</span><b>${counts[2]}/${db.rotas.length} (${percentage}%)</b></div><div class="progress" role="progressbar" aria-label="Rotas concluídas" aria-valuenow="${percentage}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percentage}%"></span></div></section><section class="panel"><div class="section-heading"><div><h2>Próximas Rotas</h2><p>Programação e acompanhamento dos trajetos</p></div><a class="link" href="#rotas">Ver todas ${icon("arrow")}</a></div><div class="table-wrap"><table><thead><tr><th>Horário</th><th>Rota</th><th>Motorista</th><th>Veículo</th><th>Ocupação</th><th>Situação</th><th></th></tr></thead><tbody>${
    [...db.rotas]
      .sort((a, b) => a.horario.localeCompare(b.horario))
      .map(
        (r) =>
          `<tr><td><b>${esc(r.horario)}</b></td><td><button class="link" data-action="route-detail" data-id="${esc(r.id)}">${esc(r.nome)}</button></td><td>${person(findName("motoristas", r.motorista))}</td><td>${esc(findName("veiculos", r.veiculo))}</td><td>${occupancy(db, r.id)} / ${esc(db.veiculos.find((v) => v.id === r.veiculo)?.capacidade || 0)}</td><td>${badge(r.situacao)}</td><td><button class="icon-button" data-action="route-detail" data-id="${esc(r.id)}" aria-label="Ver ${esc(r.nome)}">${icon("chevron")}</button></td></tr>`,
      )
      .join("") ||
    '<tr><td colspan="7" class="empty">Nenhuma rota cadastrada.</td></tr>'
  }</tbody></table></div></section><div class="dashboard-bottom"><div class="info-card"><span class="icon-tile blue">${icon("shield")}</span><div><strong>Um transporte mais organizado</strong><p>Cadastros, motoristas e rotas conectados em um só lugar.</p></div></div><a class="info-card" href="#alunos"><span class="icon-tile green">${icon("alunos")}</span><div><strong>Gestão de estudantes</strong><p>Acesse os cadastros e pontos de embarque.</p></div>${icon("arrow")}</a></div>`;
}
function options(values, selected, placeholder) {
  return `${placeholder ? `<option value="">${placeholder}</option>` : ""}${values
    .map((v) => {
      const item = typeof v === "string" ? { value: v, label: v } : v;
      return `<option value="${esc(item.value)}" ${String(selected) === String(item.value) ? "selected" : ""}>${esc(item.label)}</option>`;
    })
    .join("")}`;
}
function filtered(kind) {
  const normalize = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  return db[kind].filter(
    (r) =>
      (!search ||
        normalize(Object.values(r).join(" ")).includes(normalize(search))) &&
      (!filter || r.situacao === filter) &&
      (!school || r.escola === school) &&
      (!shift || r.turno === shift) &&
      (!routeFilter ||
        (routeFilter === "none" ? !r.rota : r.rota === routeFilter)),
  );
}
function listing(kind) {
  const rows = filtered(kind),
    totalPages = Math.max(1, Math.ceil(rows.length / 8));
  page = Math.min(page, totalPages);
  return `<div class="page-heading"><div><div class="eyebrow">CADASTROS E OPERAÇÃO</div><h1>Gestão de ${labels[kind]}</h1><p>${descriptions[kind]}</p></div><div class="heading-actions"><button class="secondary" data-action="export">${icon("download")}Exportar</button><button class="primary" data-action="create">${icon("plus")}Cadastrar ${singular[kind]}</button></div></div><section class="stats">${stats(kind)}</section>${kind === "motoristas" ? `<div class="notice"><span class="icon-tile amber">${icon("shield")}</span><div><strong>Documentação e segurança do transporte escolar</strong><p>${expiring().length ? `${expiring().length} CNH(s) precisam de atenção.` : "Mantenha as validades e a disponibilidade dos condutores atualizadas."}</p></div><button class="small-button" data-action="notifications">Ver notificações ${icon("arrow")}</button></div>` : ""}<section class="panel filters"><div class="filter-search">${icon("search")}<input id="list-search" aria-label="Buscar ${labels[kind].toLowerCase()}" placeholder="Buscar por nome${kind === "alunos" ? ", matrícula" : ""}..." value="${esc(search)}"></div><select id="status-filter" aria-label="Filtrar por situação">${options(statuses[kind], filter, "Todas as situações")}</select>${kind === "alunos" ? `<select id="school-filter" aria-label="Filtrar por escola">${options([...new Set(db.alunos.map((a) => a.escola))], school, "Todas as escolas")}</select><select id="shift-filter" aria-label="Filtrar por turno">${options(["Matutino", "Vespertino", "Integral", "Noturno"], shift, "Todos os turnos")}</select><select id="route-filter" aria-label="Filtrar por rota">${options([{ value: "none", label: "Sem rota" }, ...db.rotas.map((r) => ({ value: r.id, label: r.nome }))], routeFilter, "Todas as rotas")}</select>` : ""}<button class="icon-button" data-action="clear-filters" title="Limpar filtros" aria-label="Limpar filtros">${icon("close")}</button></section><section class="panel data-panel"><div class="table-wrap"><table><thead><tr>${headers(
    kind,
  )
    .map((h) => `<th scope="col">${h}</th>`)
    .join(
      "",
    )}<th scope="col" class="actions-cell">Ações</th></tr></thead><tbody>${
    rows
      .slice((page - 1) * 8, page * 8)
      .map((r) => row(kind, r))
      .join("") ||
    `<tr><td colspan="${headers(kind).length + 1}" class="empty">${icon("search")}<h3>Nenhum resultado encontrado</h3><p>Altere os filtros ou cadastre um novo registro.</p><button class="secondary" data-action="clear-filters">Limpar filtros</button></td></tr>`
  }</tbody></table></div><div class="pagination"><span>Mostrando <b>${rows.length ? (page - 1) * 8 + 1 : 0}–${Math.min(page * 8, rows.length)}</b> de <b>${rows.length}</b> ${labels[kind].toLowerCase()}</span><div><button class="icon-button" data-action="prev" aria-label="Página anterior" ${page === 1 ? "disabled" : ""}>‹</button><span class="page-number">${page}</span><span class="subtle">de ${totalPages}</span><button class="icon-button" data-action="next" aria-label="Próxima página" ${page === totalPages ? "disabled" : ""}>›</button></div></div></section>${kind === "motoristas" ? driverSummary() : ""}${kind === "rotas" ? '<p class="footnote">Situações atualizadas manualmente. Não há rastreamento GPS nesta demonstração.</p>' : ""}`;
}
function headers(kind) {
  return {
    alunos: [
      "Aluno",
      "Escola & turno",
      "Rota & embarque",
      "Contato / responsável",
      "Situação",
    ],
    motoristas: [
      "Motorista",
      "Telefone",
      "CNH / categoria",
      "Validade da CNH",
      "Situação",
    ],
    veiculos: ["Veículo", "Placa", "Capacidade", "Situação"],
    rotas: ["Rota / horário", "Motorista", "Veículo", "Ocupação", "Situação"],
  }[kind];
}
function row(kind, r) {
  let cells = [];
  if (kind === "alunos")
    cells = [
      person(r.nome, `Mat: ${r.matricula}`),
      `${esc(r.escola)}<small><span class="turno">${esc(r.turno)}</span></small>`,
      r.rota
        ? `<button class="link" data-action="route-detail" data-id="${esc(r.rota)}">${esc(findName("rotas", r.rota))}</button><small>Ponto: ${esc(r.ponto)}</small>`
        : `<span class="text-amber">Aguardando alocação</span><small>${esc(r.ponto || "Sem ponto cadastrado")}</small>`,
      `${esc(r.responsavel)}<small>${phone(r.telefone)}</small>`,
      badge(r.situacao),
    ];
  if (kind === "motoristas")
    cells = [
      person(r.nome),
      phone(r.telefone),
      `${esc(r.cnh)}<small>Categoria ${esc(r.categoria)}</small>`,
      `${badge(r.validade < localDate() ? "Vencida" : "Regular")}<small>${esc(r.validade.split("-").reverse().join("/"))}</small>`,
      badge(r.situacao),
    ];
  if (kind === "veiculos")
    cells = [
      person(r.nome),
      `<span class="plate">${esc(r.placa)}</span>`,
      `${esc(r.capacidade)} lugares`,
      badge(r.situacao),
    ];
  if (kind === "rotas")
    cells = [
      `<strong>${esc(r.nome)}</strong><small>Saída às ${esc(r.horario)}</small>`,
      person(findName("motoristas", r.motorista)),
      esc(findName("veiculos", r.veiculo)),
      `${occupancy(db, r.id)} / ${esc(db.veiculos.find((v) => v.id === r.veiculo)?.capacidade || 0)} alunos`,
      badge(r.situacao),
    ];
  return `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}<td><div class="row-actions">${["edit", "view", "delete"].map((a, i) => `<button class="icon-button ${a === "delete" ? "danger-icon" : ""}" data-action="${a}" data-id="${esc(r.id)}" aria-label="${["Editar", "Ver", "Excluir"][i]} ${esc(r.nome)}" title="${["Editar", "Ver detalhes", "Excluir"][i]}">${icon(["edit", "eye", "trash"][i])}</button>`).join("")}</div></td></tr>`;
}
function phone(v) {
  return esc(v.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3"));
}
function driverSummary() {
  const d = db.motoristas.filter((m) => m.categoria === "D").length,
    e = db.motoristas.length - d,
    p = db.motoristas.length ? (d / db.motoristas.length) * 100 : 0;
  return `<section class="summary-grid"><article class="panel"><h3>Disponibilidade da equipe ${icon("calendar")}</h3><p>Organização dos condutores</p>${["Disponível", "Em rota", "Em folga", "Afastado"].map((s) => `<div class="summary-line">${badge(s)}<strong>${db.motoristas.filter((m) => m.situacao === s).length}</strong></div>`).join("")}</article><article class="panel"><h3>Categorias de habilitação ${icon("shield")}</h3><p>Distribuição dos condutores cadastrados</p><div class="donut" style="--portion:${p}%"><span>${db.motoristas.length}<small>motoristas</small></span></div><div class="legend"><span><i></i>Categoria D · ${d}</span><span><i></i>Categoria E · ${e}</span></div></article><article class="panel"><h3>Operação conectada ${icon("bus")}</h3><p>Consulte os vínculos de motoristas e veículos antes de organizar uma nova saída.</p><div class="support-box">${icon("rotas")}<strong>${db.rotas.length} rotas cadastradas</strong><p>Acompanhe os horários e a ocupação de cada trajeto.</p></div><a class="secondary" href="#rotas">Consultar rotas ${icon("arrow")}</a></article></section>`;
}
function settings() {
  return `<div class="page-heading"><div><div class="eyebrow">PREFERÊNCIAS</div><h1>Configurações</h1><p>Informações do ambiente e gerenciamento dos dados de demonstração.</p></div></div><div class="settings-grid"><section class="panel"><h2>Perfil do gestor</h2><div class="profile-card">${person("Gestor Alexandria", "Administrador · Ambiente acadêmico")}</div><dl><dt>Acesso</dt><dd>Conta autenticada no Amazon Cognito</dd><dt>Município</dt><dd>Alexandria / RN</dd><dt>Versão</dt><dd>SIGTE 1.0</dd></dl></section><section class="panel"><h2>Dados da demonstração</h2><p>Os cadastros ficam salvos somente neste navegador. Eles não são compartilhados entre computadores. Não utilize dados pessoais reais.</p><button class="secondary" data-action="backup">${icon("download")}Baixar cópia dos cadastros</button><hr><h3>Restaurar dados iniciais</h3><p>Substitui os cadastros deste navegador pelos exemplos fornecidos com o projeto.</p><button class="danger" data-action="reset">Restaurar demonstração</button></section></div>`;
}
function bindFilters() {
  const bindings = {
    "list-search": (v) => (search = v),
    "status-filter": (v) => (filter = v),
    "school-filter": (v) => (school = v),
    "shift-filter": (v) => (shift = v),
    "route-filter": (v) => (routeFilter = v),
  };
  for (const [id, set] of Object.entries(bindings)) {
    const el = document.getElementById(id);
    el?.addEventListener(id === "list-search" ? "input" : "change", () => {
      const pos = el.selectionStart;
      set(el.value);
      page = 1;
      render();
      const fresh = document.getElementById(id);
      fresh.focus();
      if (id === "list-search") fresh.setSelectionRange(pos, pos);
    });
  }
}
function modal(title, body) {
  document.querySelector("dialog")?.remove();
  const opener = document.activeElement;
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-labelledby", "dialog-title");
  dialog.innerHTML = `<div class="dialog-heading"><div><div class="eyebrow">SIGTE ALEXANDRIA</div><h2 id="dialog-title">${esc(title)}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Fechar janela">${icon("close")}</button></div><div class="dialog-body">${body}</div>`;
  document.body.append(dialog);
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (opener?.isConnected) opener.focus();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  });
  dialog.showModal();
  return dialog;
}
const closeModal = () => document.querySelector("dialog")?.close();
const fieldNames = {
  nome: "Nome",
  matricula: "Matrícula",
  escola: "Escola",
  turno: "Turno",
  rota: "Rota",
  ponto: "Ponto de embarque",
  responsavel: "Responsável",
  telefone: "Telefone com DDD",
  situacao: "Situação",
  cnh: "Número da CNH",
  categoria: "Categoria da CNH",
  validade: "Validade da CNH",
  placa: "Placa",
  capacidade: "Capacidade de passageiros",
  horario: "Horário de saída",
  motorista: "Motorista",
  veiculo: "Veículo",
};
function formFields(kind) {
  return {
    alunos: [
      "nome",
      "matricula",
      "escola",
      "turno",
      "rota",
      "ponto",
      "responsavel",
      "telefone",
      "situacao",
    ],
    motoristas: [
      "nome",
      "telefone",
      "cnh",
      "categoria",
      "validade",
      "situacao",
    ],
    veiculos: ["nome", "placa", "capacidade", "situacao"],
    rotas: ["nome", "horario", "motorista", "veiculo", "situacao"],
  }[kind];
}
function editor(kind, id) {
  const value = db[kind].find((r) => r.id === id) || {
    situacao: statuses[kind][0],
  };
  const selectors = {
    turno: ["Matutino", "Vespertino", "Integral", "Noturno"],
    rota: db.rotas.map((r) => ({ value: r.id, label: r.nome })),
    categoria: ["D", "E"],
    motorista: db.motoristas.map((r) => ({ value: r.id, label: r.nome })),
    veiculo: db.veiculos.map((r) => ({
      value: r.id,
      label: `${r.nome} · ${r.capacidade} lugares`,
    })),
    situacao: statuses[kind],
  };
  const fields = formFields(kind)
    .map((key) => {
      const required = !["rota", "ponto"].includes(key);
      const type =
        {
          telefone: "tel",
          validade: "date",
          horario: "time",
          capacidade: "number",
        }[key] || "text";
      return `<div class="field ${key === "nome" ? "full" : ""}"><label for="field-${key}">${fieldNames[key]}${required ? ' <span aria-hidden="true">*</span>' : ""}</label>${selectors[key] ? `<select id="field-${key}" name="${key}" ${required ? "required" : ""} aria-describedby="error-${key}">${options(selectors[key], value[key], key === "rota" ? "Sem rota definida" : "Selecione...")}</select>` : `<input id="field-${key}" name="${key}" type="${type}" value="${esc(value[key] || "")}" ${required ? "required" : ""} ${key === "capacidade" ? 'min="1" max="80" step="1"' : ""} ${["cnh", "telefone"].includes(key) ? 'inputmode="numeric"' : ""} maxlength="${key === "cnh" ? 11 : key === "telefone" ? 16 : 150}" aria-describedby="error-${key}">`}<small class="error" id="error-${key}"></small></div>`;
    })
    .join("");
  modal(
    `${id ? "Editar" : "Cadastrar"} ${singular[kind]}`,
    `<p class="form-note">Preencha os campos abaixo. Os campos com * são obrigatórios.</p><form id="record-form" data-kind="${kind}" data-id="${esc(id || "")}" novalidate><div class="form-grid">${fields}</div><div class="dialog-actions"><button type="button" class="secondary" data-action="close-modal">Cancelar</button><button type="submit" class="primary">${icon("check")}Salvar ${singular[kind]}</button></div></form>`,
  );
}
function details(kind, id) {
  const r = db[kind].find((v) => v.id === id);
  if (!r) return;
  modal(
    `Detalhes do ${singular[kind].toLowerCase()}`,
    `<div class="detail-person">${person(r.nome)}</div><dl>${formFields(kind)
      .filter((k) => k !== "nome")
      .map(
        (k) =>
          `<dt>${fieldNames[k]}</dt><dd>${esc(["rota", "motorista", "veiculo"].includes(k) ? findName({ rota: "rotas", motorista: "motoristas", veiculo: "veiculos" }[k], r[k]) : r[k] || "Não informado")}</dd>`,
      )
      .join(
        "",
      )}${kind === "rotas" ? `<dt>Alunos alocados</dt><dd>${occupancy(db, id)}</dd>` : ""}</dl><div class="dialog-actions"><button class="secondary" data-action="close-modal">Fechar</button><button class="primary" data-action="edit-detail" data-kind="${kind}" data-id="${esc(id)}">${icon("edit")}Editar cadastro</button></div>`,
  );
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function notifications() {
  const missing = db.alunos.filter((a) => !a.rota && a.situacao !== "Inativo");
  const crowded = db.rotas.filter((r) => {
    const v = db.veiculos.find((v) => v.id === r.veiculo);
    return v && occupancy(db, r.id) >= v.capacidade * 0.9;
  });
  modal(
    "Central de notificações",
    `<div class="notification-list">${missing.length ? `<a href="#alunos" data-action="close-modal">${icon("alunos")}<span><strong>${missing.length} alunos aguardam alocação</strong><small>Consulte os cadastros para definir suas rotas.</small></span>${icon("chevron")}</a>` : ""}${expiring()
      .map(
        (m) =>
          `<button data-action="driver-detail" data-id="${esc(m.id)}">${icon("alert")}<span><strong>Verifique a CNH de ${esc(m.nome)}</strong><small>Validade: ${esc(m.validade.split("-").reverse().join("/"))}</small></span></button>`,
      )
      .join(
        "",
      )}${crowded.map((r) => `<button data-action="route-detail" data-id="${esc(r.id)}">${icon("alert")}<span><strong>${esc(r.nome)} próxima da capacidade</strong><small>Revise a alocação dos estudantes.</small></span></button>`).join("")}${!missing.length && !expiring().length && !crowded.length ? "<p>Nenhuma pendência encontrada.</p>" : ""}</div>`,
  );
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const { action, id, kind } = button.dataset;
  switch (action) {
    case "password": {
      const input = document.querySelector("#password");
      input.type = input.type === "password" ? "text" : "password";
      button.setAttribute(
        "aria-label",
        input.type === "password" ? "Mostrar senha" : "Ocultar senha",
      );
      break;
    }
    case "cognito-login":
      beginLogin().catch(() => { loginError = "Não foi possível iniciar o login. Tente novamente."; login(); });
      break;
    case "chat-reconnect":
      connectChat(true);
      break;
    case "logout":
      disconnectChat();
      signedIn = false;
      signOut();
      location.hash = "login";
      render();
      break;
    case "menu":
      menuOpen = !menuOpen;
      render();
      break;
    case "new-route":
      editor("rotas");
      break;
    case "create":
      editor(current());
      break;
    case "edit":
      editor(current(), id);
      break;
    case "view":
      details(current(), id);
      break;
    case "route-detail":
      details("rotas", id);
      break;
    case "driver-detail":
      details("motoristas", id);
      break;
    case "edit-detail":
      editor(kind, id);
      break;
    case "close-modal":
      closeModal();
      break;
    case "delete": {
      const error = deletionError(current(), id, db);
      if (error) {
        notify(error);
        break;
      }
      const item = db[current()].find((r) => r.id === id);
      modal(
        "Excluir cadastro",
        `<p>Deseja excluir <strong>${esc(item.nome)}</strong>? Esta ação não pode ser desfeita.</p><div class="dialog-actions"><button class="secondary" data-action="close-modal">Cancelar</button><button class="danger" data-action="confirm-delete" data-kind="${current()}" data-id="${esc(id)}">Excluir cadastro</button></div>`,
      );
      break;
    }
    case "confirm-delete": {
      const next = structuredClone(db);
      const error = deletionError(kind, id, next);
      if (error) {
        notify(error);
        break;
      }
      next[kind] = next[kind].filter((r) => r.id !== id);
      if (persist(next)) {
        closeModal();
        render();
        notify("Cadastro excluído.");
      }
      break;
    }
    case "clear-filters":
      search = filter = school = shift = routeFilter = "";
      page = 1;
      render();
      break;
    case "prev":
      page--;
      render();
      break;
    case "next":
      page++;
      render();
      break;
    case "notifications":
      notifications();
      break;
    case "export": {
      const k = current(),
        fields = formFields(k);
      const data = filtered(k).map((r) =>
        fields
          .map((f) =>
            csvCell(
              ["rota", "motorista", "veiculo"].includes(f)
                ? findName(
                    {
                      rota: "rotas",
                      motorista: "motoristas",
                      veiculo: "veiculos",
                    }[f],
                    r[f],
                  )
                : r[f],
            ),
          )
          .join(";"),
      );
      download(
        `sigte-${k}-${localDate()}.csv`,
        "\uFEFF" +
          [fields.map((f) => csvCell(fieldNames[f])).join(";"), ...data].join(
            "\r\n",
          ),
        "text/csv;charset=utf-8",
      );
      notify(`${data.length} registros exportados.`);
      break;
    }
    case "backup":
      download(
        `sigte-backup-${localDate()}.json`,
        JSON.stringify(db, null, 2),
        "application/json",
      );
      notify("Cópia dos cadastros exportada.");
      break;
    case "reset":
      modal(
        "Restaurar demonstração",
        `<p>Todos os cadastros salvos neste navegador serão substituídos pelos dados iniciais. Exporte uma cópia antes de continuar.</p><div class="dialog-actions"><button class="secondary" data-action="close-modal">Cancelar</button><button class="danger" data-action="confirm-reset">Restaurar dados</button></div>`,
      );
      break;
    case "confirm-reset":
      if (persist(structuredClone(seed))) {
        closeModal();
        render();
        notify("Dados iniciais restaurados.");
      }
      break;
    case "search-result":
      closeModal();
      if (current() !== kind) location.hash = kind;
      details(kind, id);
      break;
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "record-form") {
    e.preventDefault();
    const form = e.target,
      kind = form.dataset.kind;
    const value = Object.fromEntries(new FormData(form));
    for (const key of Object.keys(value)) value[key] = value[key].trim();
    value.id = form.dataset.id || crypto.randomUUID();
    if (value.telefone) value.telefone = value.telefone.replace(/\D/g, "");
    if (value.placa)
      value.placa = value.placa.toUpperCase().replace(/[-\s]/g, "");
    if (value.capacidade) value.capacidade = Number(value.capacidade);
    const errors = validate(kind, value, db);
    for (const key of formFields(kind)) {
      document.getElementById(`error-${key}`).textContent = errors[key] || "";
      document
        .getElementById(`field-${key}`)
        .setAttribute("aria-invalid", String(!!errors[key]));
    }
    if (Object.keys(errors).length) {
      document.getElementById(`field-${Object.keys(errors)[0]}`).focus();
      return;
    }
    const next = structuredClone(db),
      index = next[kind].findIndex((r) => r.id === value.id);
    if (index === -1) next[kind].push(value);
    else next[kind][index] = value;
    if (persist(next)) {
      closeModal();
      render();
      notify(`${singular[kind]} salvo com sucesso.`);
    }
    return;
  }
  if (e.target.id === "global-search") {
    e.preventDefault();
    const query = e.target.query.value.trim().toLocaleLowerCase("pt-BR");
    if (!query) return;
    const results = Object.keys(seed).flatMap((kind) =>
      db[kind]
        .filter((r) =>
          Object.values(r).join(" ").toLocaleLowerCase("pt-BR").includes(query),
        )
        .map((r) => ({ kind, ...r })),
    );
    modal(
      "Resultados da busca",
      `<p>${results.length} resultado(s) para “${esc(query)}”.</p><div class="notification-list">${results.map((r) => `<button data-action="search-result" data-kind="${r.kind}" data-id="${esc(r.id)}">${icon(r.kind)}<span><strong>${esc(r.nome)}</strong><small>${labels[r.kind]}</small></span>${icon("chevron")}</button>`).join("") || "<p>Tente outro nome, matrícula ou placa.</p>"}</div>`,
    );
  }
});
window.addEventListener("hashchange", () => {
  search = filter = school = shift = routeFilter = "";
  page = 1;
  menuOpen = false;
  render();
  document.querySelector("#main")?.focus();
  window.scrollTo(0, 0);
});
render();

finishLogin().then(ok => {
  if (!ok) return;
  signedIn = true;
  if (current() === "login" || !location.hash) location.hash = "dashboard";
  render();
  connectChat();
}).catch(error => { loginError = error.message || "Não foi possível concluir o login."; render(); });

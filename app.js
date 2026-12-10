// CRM de prospectos · Clínica Los Altos
// Todo el seguimiento se guarda en localStorage de este navegador.
(() => {
  "use strict";

  const KEY = "losaltos-crm-v1";
  const KEY_CFG = "losaltos-crm-cfg";
  const ETAPAS = [
    ["por-contactar", "Por contactar"],
    ["contactado", "Contactado"],
    ["interesado", "Interesado"],
    ["reunion", "Reunión"],
    ["convenio", "Convenio"],
    ["descartado", "Descartado"],
  ];
  const ETAPA_TXT = Object.fromEntries(ETAPAS);
  const ORDEN_PRIORIDAD = { Alta: 0, Media: 1, Base: 2 };
  const CLINICA = {
    tel: "662 380 0030",
    urgencias: "662 138 7801",
    direccion: "Centro Médico Avanzado, Calle Gral. José María Yáñez 21, San Benito, Hermosillo",
    instagram: "@losaltosclinica",
    web: "https://saludlosaltos.com",
    folleto: "https://saludlosaltos.com/pdf/folleto-los-altos.pdf",
    folletoTms: "https://saludlosaltos.com/pdf/folleto-tms-depresion.pdf",
  };

  const $ = (s) => document.querySelector(s);
  const hoy = () => new Date().toISOString().slice(0, 10);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Datos ----------
  function nuevoDesdeSemilla(s) {
    return {
      id: s.id, nombre: s.nombre, enfoque: s.enfoque || "", ciudad: s.ciudad || "", direccion: s.direccion || "",
      telefono: s.telefono || "", correo: s.correo || "", web: s.web || "", fuente: s.fuente || "", url: s.url || "",
      prioridad: s.prioridad || "Base", etapa: s.etapa || "por-contactar", ultimoContacto: "",
      proximaAccion: "", proximaFecha: "", notas: s.notasPublicas || "",
      fuenteFecha: typeof FECHA_CONSULTA !== "undefined" ? FECHA_CONSULTA : "",
    };
  }

  function cargar() {
    let st;
    try { st = JSON.parse(localStorage.getItem(KEY)); } catch { st = null; }
    if (!st || !Array.isArray(st.items)) st = { items: [], borrados: [] };
    st.borrados = st.borrados || [];
    // Agrega registros de la lista inicial que aún no existan (sin pisar el seguimiento)
    const ids = new Set(st.items.map((p) => p.id));
    (typeof DATOS_INICIALES !== "undefined" ? DATOS_INICIALES : []).forEach((s) => {
      if (!ids.has(s.id) && !st.borrados.includes(s.id)) st.items.push(nuevoDesdeSemilla(s));
    });
    return st;
  }

  let estado = cargar();
  guardar(true);

  function guardar(silencioso) {
    estado.guardado = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify(estado));
    $("#savedInfo").textContent = "Guardado en este navegador · " + new Date(estado.guardado).toLocaleString("es-MX");
    if (!silencioso) toast("Guardado");
  }

  const cfg = (() => { try { return JSON.parse(localStorage.getItem(KEY_CFG)) || {}; } catch { return {}; } })();

  // ---------- Utilidades de contacto ----------
  function telefonos(p) {
    return (p.telefono || "").split(/[\/,;]| y /).map((t) => t.replace(/\D/g, "")).filter((t) => t.length >= 10);
  }
  function waNumero(p) {
    const t = telefonos(p)[0];
    if (!t) return "";
    return t.length === 10 ? "52" + t : t;
  }
  function saludo(p) {
    const m = p.nombre.match(/^(.*?)\s*\((clínica|clinica)/i);
    if (m) return "equipo de " + m[1].trim();
    return p.nombre;
  }
  function firma() {
    const partes = [cfg.nombre || "[Tu nombre]", cfg.cargo || "[Tu cargo]", "Clínica Los Altos, Salud Mental y Adicciones"];
    if (cfg.tel) partes.push("Tel. y WhatsApp " + cfg.tel);
    if (cfg.correo) partes.push(cfg.correo);
    return partes.join("\n");
  }
  const SERVICIOS = [
    "• Tratamiento residencial intensivo",
    "• Tratamiento ambulatorio multidisciplinario, con más de 12 especialistas",
    "• Estimulación magnética transcraneal (TMS) para la depresión, con equipo MagVenture",
    "• Pellet (implante subcutáneo) de naltrexona",
    "• Intervención en crisis e internamiento urgente 24/7",
  ].join("\n");

  // ---------- Plantillas ----------
  const PLANTILLAS = [
    {
      id: "wa1", canal: "WhatsApp", titulo: "Primer mensaje",
      texto: (p) =>
`Hola, ${saludo(p)}. Le saluda ${cfg.nombre || "[Tu nombre]"}, de Clínica Los Altos, Salud Mental y Adicciones, en Hermosillo.

Vi su perfil profesional en ${p.fuente ? p.fuente.replace(/\s*\(.*\)$/, "") : "un directorio de psicólogos"} y quería presentarle la clínica como opción de referencia para pacientes que en algún momento necesiten un nivel de atención adicional:
${SERVICIOS}

Nos gustaría platicar con usted un convenio de referencia: cómo canalizar pacientes y cómo mantenerle al tanto de su evolución, siempre con el consentimiento del paciente.

¿Le puedo compartir nuestro folleto o agendar 15 minutos esta semana para platicarlo? Muchas gracias.`,
    },
    {
      id: "wa2", canal: "WhatsApp", titulo: "Seguimiento (5 a 7 días sin respuesta)",
      texto: (p) =>
`Hola, ${saludo(p)}. Le escribo de nuevo de Clínica Los Altos por si mi mensaje anterior se perdió.

Le dejo nuestro folleto para cuando le sea útil: ${CLINICA.folleto}
Y el de TMS para la depresión: ${CLINICA.folletoTms}

Si algún paciente suyo necesita atención urgente, nuestra línea de admisiones atiende 24/7 al ${CLINICA.urgencias}. Con gusto platicamos cuando tenga un espacio.`,
    },
    {
      id: "mail1", canal: "Correo", titulo: "Presentación y propuesta de convenio",
      asunto: () => "Clínica Los Altos: convenio de referencia de pacientes en salud mental y adicciones",
      texto: (p) =>
`${/^equipo/.test(saludo(p)) ? "Estimado" : "Estimado(a)"} ${saludo(p)}:

Le escribo de parte de Clínica Los Altos, Salud Mental y Adicciones, en Hermosillo. Conocimos su trabajo${p.enfoque ? " en " + p.enfoque.split(",")[0].trim().toLowerCase() : ""} por su perfil profesional y nos gustaría presentarle la clínica como opción de referencia para sus pacientes.

Qué ofrecemos:
${SERVICIOS}

Qué le proponemos:
• Un canal directo para referir pacientes, con respuesta rápida en casos urgentes (admisiones 24/7: ${CLINICA.urgencias}).
• Información sobre la evolución de su paciente, siempre con su consentimiento, para que la psicoterapia continúe al terminar el tratamiento con nosotros.
• Una visita a la clínica o una reunión breve, presencial o en línea, cuando le acomode.

Le comparto nuestros folletos:
• Clínica Los Altos: ${CLINICA.folleto}
• TMS para la depresión: ${CLINICA.folletoTms}

Las citas son en ${CLINICA.direccion}. Teléfono y WhatsApp ${CLINICA.tel}. Instagram ${CLINICA.instagram}.

¿Tendría 15 minutos en los próximos días para platicarlo?

Saludos cordiales,
${firma()}`,
    },
    {
      id: "mail2", canal: "Correo", titulo: "Después de la reunión",
      asunto: () => "Gracias por la reunión · Clínica Los Altos",
      texto: (p) =>
`${/^equipo/.test(saludo(p)) ? "Estimado" : "Estimado(a)"} ${saludo(p)}:

Gracias por su tiempo. Como lo platicamos, le resumo cómo referir pacientes a Clínica Los Altos:
• Citas y valoración: ${CLINICA.tel} (teléfono y WhatsApp).
• Urgencias e internamiento 24/7: ${CLINICA.urgencias}.
• Al referir, indíquenos que el paciente viene de su parte, para mantenerle informado(a) con el consentimiento del paciente.

[Agrega aquí los acuerdos de la reunión y el siguiente paso.]

Quedo a sus órdenes para cualquier duda.

Saludos cordiales,
${firma()}`,
    },
    {
      id: "call", canal: "Llamada", titulo: "Guion de llamada",
      texto: (p) =>
`1. Saludo: "Buenos días, ¿${/^equipo/.test(saludo(p)) ? "hablo a " + saludo(p).replace(/^equipo de /, "") : "hablo con " + saludo(p)}? Le habla ${cfg.nombre || "[Tu nombre]"}, de Clínica Los Altos, Salud Mental y Adicciones, aquí en Hermosillo. ¿Tiene dos minutos?"
   · Si contesta recepción: "Busco a ${saludo(p)} para presentarle la clínica como opción de referencia de pacientes. ¿Cuál es el mejor horario o el mejor medio para contactarle?" Anota el nombre de quien atendió.

2. Motivo: "Trabajamos con psicólogos de la ciudad como clínica de referencia para pacientes que necesitan un nivel de atención adicional: tratamiento residencial, ambulatorio con más de 12 especialistas, TMS para la depresión, pellet de naltrexona e internamiento urgente las 24 horas."

3. Pregunta abierta: "¿Le ha tocado tener pacientes con consumo de sustancias, depresión que no mejora o crisis que necesiten más apoyo? ¿A dónde los canaliza ahora?"

4. Propuesta: "Nos gustaría platicar un convenio sencillo: cómo canalizar pacientes y cómo mantenerle al tanto de su evolución, con el consentimiento del paciente. ¿Le parece una reunión de 15 minutos, presencial o en línea?"

5. Cierre:
   · Si acepta: agenda fecha y hora y pide su correo para mandar los folletos.
   · Si pide información: "Con gusto le mando los folletos por WhatsApp o correo. ¿A cuál?"
   · Si no le interesa: agradece y deja el número de urgencias 24/7 (${CLINICA.urgencias}) por si algún día lo necesita.

6. Después de colgar, registra en el CRM la etapa, la fecha, la próxima acción y las notas.`,
    },
  ];

  // ---------- Render tabla ----------
  const filtros = { q: "", ciudad: "", prioridad: "", etapa: "", pendientes: false };

  function vencida(p) {
    return p.proximaFecha && p.proximaFecha <= hoy() && !["convenio", "descartado"].includes(p.etapa);
  }

  function visibles() {
    const q = filtros.q.toLowerCase();
    return estado.items
      .filter((p) => !filtros.ciudad || p.ciudad === filtros.ciudad)
      .filter((p) => !filtros.prioridad || p.prioridad === filtros.prioridad)
      .filter((p) => !filtros.etapa || p.etapa === filtros.etapa)
      .filter((p) => !filtros.pendientes || vencida(p))
      .filter((p) => !q || [p.nombre, p.enfoque, p.direccion, p.notas, p.ciudad].join(" ").toLowerCase().includes(q))
      .sort((a, b) =>
        (a.etapa === "descartado") - (b.etapa === "descartado") ||
        (ORDEN_PRIORIDAD[a.prioridad] ?? 3) - (ORDEN_PRIORIDAD[b.prioridad] ?? 3) ||
        a.nombre.localeCompare(b.nombre, "es"));
  }

  function renderStats() {
    const cuenta = Object.fromEntries(ETAPAS.map(([k]) => [k, 0]));
    estado.items.forEach((p) => (cuenta[p.etapa] = (cuenta[p.etapa] || 0) + 1));
    const pend = estado.items.filter(vencida).length;
    $("#stats").innerHTML =
      `<div class="stat ${filtros.etapa === "" ? "active" : ""}" data-etapa=""><b>${estado.items.length}</b><span>Todos</span></div>` +
      ETAPAS.map(([k, t]) => `<div class="stat ${filtros.etapa === k ? "active" : ""}" data-etapa="${k}"><b>${cuenta[k]}</b><span>${t}</span></div>`).join("") +
      `<div class="stat" data-pend="1" title="Próximas acciones vencidas o para hoy"><b class="${pend ? "late" : ""}">${pend}</b><span>Seguimientos pendientes</span></div>`;
  }

  function fecha(f) {
    if (!f) return "";
    const [y, m, d] = f.split("-");
    return `${d}/${m}/${y}`;
  }

  function renderTabla() {
    const lista = visibles();
    const tb = $("#rows");
    if (!lista.length) {
      tb.innerHTML = `<tr><td colspan="8" class="empty">Ningún prospecto coincide con los filtros.</td></tr>`;
      return;
    }
    tb.innerHTML = lista.map((p) => {
      const wa = waNumero(p);
      const tels = telefonos(p);
      const contacto = [
        p.telefono ? `<div>${esc(p.telefono)}</div>` : `<div class="sub">Sin teléfono publicado</div>`,
        p.correo ? `<div class="sub">${esc(p.correo)}</div>` : "",
        p.web ? `<div class="sub">${esc(p.web)}</div>` : "",
      ].join("");
      return `<tr>
        <td><div class="name">${esc(p.nombre)}</div><div class="sub">${esc(p.enfoque)}</div><span class="pill ${esc(p.prioridad)}">Prioridad ${esc(p.prioridad)}</span></td>
        <td><div>${esc(p.ciudad)}</div><div class="sub">${esc(p.direccion)}</div></td>
        <td>${contacto}</td>
        <td><select data-id="${esc(p.id)}" class="selEtapa" aria-label="Etapa de ${esc(p.nombre)}">${ETAPAS.map(([k, t]) => `<option value="${k}" ${p.etapa === k ? "selected" : ""}>${t}</option>`).join("")}</select></td>
        <td>${fecha(p.ultimoContacto) || '<span class="sub">—</span>'}</td>
        <td>${p.proximaAccion ? esc(p.proximaAccion) : '<span class="sub">—</span>'}${p.proximaFecha ? `<div class="${vencida(p) ? "late" : "sub"}">${fecha(p.proximaFecha)}</div>` : ""}${p.notas ? `<div class="sub" title="${esc(p.notas)}">📝 ${esc(p.notas.length > 70 ? p.notas.slice(0, 70) + "…" : p.notas)}</div>` : ""}</td>
        <td>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.fuente || "Ver fuente")}</a>` : esc(p.fuente)}${p.fuenteFecha ? `<div class="sub">Consultado ${fecha(p.fuenteFecha)}</div>` : ""}</td>
        <td><div class="actions">
          <button data-act="edit" data-id="${esc(p.id)}">Editar</button>
          ${wa ? `<a href="https://wa.me/${wa}?text=${encodeURIComponent(PLANTILLAS[0].texto(p))}" target="_blank" rel="noopener" title="Abre WhatsApp con el primer mensaje escrito. Tú decides si lo envías.">WhatsApp</a>` : ""}
          ${p.correo ? `<a href="mailto:${esc(p.correo)}?subject=${encodeURIComponent(PLANTILLAS[2].asunto(p))}&body=${encodeURIComponent(PLANTILLAS[2].texto(p))}" title="Abre tu correo con la plantilla. Tú decides si lo envías.">Correo</a>` : ""}
          ${tels[0] ? `<a href="tel:+52${tels[0].slice(-10)}">Llamar</a>` : ""}
          <button data-act="guion" data-id="${esc(p.id)}">Guion</button>
        </div></td>
      </tr>`;
    }).join("");
  }

  function renderCiudades() {
    const sel = $("#fCiudad");
    const actual = sel.value;
    const ciudades = [...new Set(estado.items.map((p) => p.ciudad).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    sel.innerHTML = `<option value="">Todas las ciudades</option>` + ciudades.map((c) => `<option>${esc(c)}</option>`).join("");
    sel.value = actual;
  }

  function render() { renderStats(); renderTabla(); renderCiudades(); renderPlantillas(); }

  // ---------- Plantillas: vista ----------
  function renderPlantillas() {
    const sel = $("#tplProspecto");
    const actual = sel.value;
    const activos = estado.items.filter((p) => p.etapa !== "descartado").sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    sel.innerHTML = activos.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join("");
    if (actual && activos.some((p) => p.id === actual)) sel.value = actual;
    const p = estado.items.find((x) => x.id === sel.value) || activos[0];
    if (!p) { $("#tplList").innerHTML = ""; return; }
    $("#tplList").innerHTML = PLANTILLAS.map((t) => `
      <div class="card">
        <h3>${esc(t.canal)} · ${esc(t.titulo)}</h3>
        ${t.asunto ? `<p><b>Asunto:</b> ${esc(t.asunto(p))}</p>` : ""}
        <div class="tpl">${esc(t.texto(p))}</div>
        <div class="bar" style="margin:8px 0 0"><button class="b" data-copy="${t.id}">Copiar texto</button></div>
      </div>`).join("");
  }

  // ---------- Diálogo ----------
  const dlg = $("#dlg");
  const frm = $("#frm");
  const campo = (k) => frm.elements.namedItem(k);
  campo("etapa").innerHTML = ETAPAS.map(([k, t]) => `<option value="${k}">${t}</option>`).join("");
  let editId = null;

  function abrir(p) {
    editId = p ? p.id : null;
    $("#dlgTitle").textContent = p ? "Editar prospecto" : "Nuevo prospecto";
    $("#btnBorrar").hidden = !p;
    const v = p || { ciudad: "Hermosillo", prioridad: "Media", etapa: "por-contactar" };
    ["nombre", "enfoque", "ciudad", "prioridad", "direccion", "telefono", "correo", "web", "fuente", "url", "etapa", "ultimoContacto", "proximaAccion", "proximaFecha", "notas"]
      .forEach((k) => (campo(k).value = v[k] || ""));
    if (!campo("prioridad").value) campo("prioridad").value = "Media";
    if (!campo("etapa").value) campo("etapa").value = "por-contactar";
    dlg.returnValue = "";
    dlg.showModal();
  }

  dlg.addEventListener("close", () => {
    if (dlg.returnValue !== "ok") return;
    const datos = Object.fromEntries(new FormData(frm).entries());
    if (editId) {
      Object.assign(estado.items.find((p) => p.id === editId), datos);
    } else {
      estado.items.push({ ...datos, id: "n-" + Date.now().toString(36), fuenteFecha: hoy() });
    }
    guardar();
    render();
  });

  $("#btnBorrar").addEventListener("click", () => {
    const p = estado.items.find((x) => x.id === editId);
    if (!p || !confirm(`¿Eliminar a ${p.nombre} del CRM? Si solo ya no te interesa, mejor cambia la etapa a «Descartado».`)) return;
    estado.items = estado.items.filter((x) => x.id !== editId);
    estado.borrados.push(editId);
    dlg.close("cancel");
    guardar();
    render();
  });

  // ---------- Eventos ----------
  document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("nav button").forEach((x) => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll("main > section").forEach((s) => (s.hidden = s.id !== "tab-" + b.dataset.tab));
  }));

  $("#q").addEventListener("input", (e) => { filtros.q = e.target.value; renderTabla(); });
  $("#fCiudad").addEventListener("change", (e) => { filtros.ciudad = e.target.value; renderTabla(); });
  $("#fPrioridad").addEventListener("change", (e) => { filtros.prioridad = e.target.value; renderTabla(); });
  $("#fPendientes").addEventListener("change", (e) => { filtros.pendientes = e.target.checked; renderTabla(); });
  $("#btnNuevo").addEventListener("click", () => abrir(null));

  $("#stats").addEventListener("click", (e) => {
    const s = e.target.closest(".stat");
    if (!s) return;
    if (s.dataset.pend) { filtros.pendientes = !filtros.pendientes; $("#fPendientes").checked = filtros.pendientes; }
    else filtros.etapa = s.dataset.etapa;
    renderStats(); renderTabla();
  });

  $("#rows").addEventListener("change", (e) => {
    if (!e.target.classList.contains("selEtapa")) return;
    const p = estado.items.find((x) => x.id === e.target.dataset.id);
    p.etapa = e.target.value;
    if (p.etapa !== "por-contactar" && p.etapa !== "descartado") p.ultimoContacto = hoy();
    guardar();
    render();
  });

  $("#rows").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const p = estado.items.find((x) => x.id === b.dataset.id);
    if (b.dataset.act === "edit") abrir(p);
    if (b.dataset.act === "guion") {
      $("#guionText").textContent = PLANTILLAS.find((t) => t.id === "call").texto(p);
      $("#dlgGuion").showModal();
    }
  });

  $("#tplProspecto").addEventListener("change", renderPlantillas);
  $("#tplList").addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-copy]");
    if (!b) return;
    const p = estado.items.find((x) => x.id === $("#tplProspecto").value);
    const t = PLANTILLAS.find((x) => x.id === b.dataset.copy);
    const txt = (t.asunto ? "Asunto: " + t.asunto(p) + "\n\n" : "") + t.texto(p);
    try { await navigator.clipboard.writeText(txt); toast("Texto copiado"); }
    catch { toast("No se pudo copiar; selecciónalo a mano"); }
  });

  ["Nombre", "Cargo", "Tel", "Correo"].forEach((k) => {
    const el = $("#cfg" + k);
    el.value = cfg[k.toLowerCase()] || "";
    el.addEventListener("input", () => {
      cfg[k.toLowerCase()] = el.value.trim();
      localStorage.setItem(KEY_CFG, JSON.stringify(cfg));
      renderPlantillas();
      renderTabla();
    });
  });

  // ---------- Exportar / importar ----------
  function descargar(nombre, contenido, tipo) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  $("#btnExportJson").addEventListener("click", () =>
    descargar(`crm-los-altos-respaldo-${hoy()}.json`, JSON.stringify(estado, null, 2), "application/json"));

  $("#btnExportCsv").addEventListener("click", () => {
    const cols = [["nombre", "Nombre"], ["enfoque", "Especialidad o enfoque"], ["ciudad", "Ciudad"], ["direccion", "Consultorio o dirección"], ["telefono", "Teléfono o WhatsApp"], ["correo", "Correo"], ["web", "Sitio web o red social"], ["fuente", "Fuente del dato"], ["url", "Liga de la fuente"], ["prioridad", "Prioridad"], ["etapa", "Etapa"], ["ultimoContacto", "Último contacto"], ["proximaAccion", "Próxima acción"], ["proximaFecha", "Fecha próxima acción"], ["notas", "Notas"]];
    const celda = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const filas = estado.items.map((p) => cols.map(([k]) => celda(k === "etapa" ? ETAPA_TXT[p.etapa] : p[k])).join(","));
    descargar(`crm-los-altos-${hoy()}.csv`, "﻿" + [cols.map(([, t]) => celda(t)).join(","), ...filas].join("\r\n"), "text/csv;charset=utf-8");
  });

  $("#fileImport").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!Array.isArray(data.items)) throw new Error("formato");
      if (!confirm(`Esto reemplaza lo que hay en este navegador con el respaldo (${data.items.length} prospectos). ¿Continuar?`)) return;
      estado = { items: data.items, borrados: data.borrados || [] };
      guardar();
      render();
    } catch { alert("El archivo no es un respaldo válido de este CRM."); }
    finally { e.target.value = ""; }
  });

  // ---------- Toast ----------
  let tt;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove("show"), 1600);
  }

  render();
})();

// SGF: indicadores e consulta KNN. Equipe Isaac & Isaque.
// Tudo é calculado aqui a partir de window.SGF_BASE (data.js).
(function () {
  "use strict";

  var BASE = window.SGF_BASE;
  var SPLIT = window.SGF_SPLIT;
  var REF = window.SGF_REF_PYTHON;
  var K = 3;
  var CLASSES = ["A", "B", "C"];

  // ---------- formatação ----------
  function num(v, casas) {
    return v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }
  function brl(v) { return "R$ " + num(v, 2); }
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // ---------- estatística ----------
  function media(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function mediana(a) {
    var b = a.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(b.length / 2);
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  }
  function desvioAmostral(a) {
    var m = media(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1));
  }
  function desvioPopulacional(a) {
    var m = media(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / a.length);
  }
  // Devolve {r} ou {r: null, motivo}
  function pearson(x, y) {
    if (x.length !== y.length || x.length < 2) return { r: null, motivo: "menos de dois pares de valores" };
    var mx = media(x), my = media(y), sxy = 0, sxx = 0, syy = 0;
    for (var i = 0; i < x.length; i++) {
      sxy += (x[i] - mx) * (y[i] - my);
      sxx += (x[i] - mx) * (x[i] - mx);
      syy += (y[i] - my) * (y[i] - my);
    }
    if (sxx === 0) return { r: null, motivo: "QTD tem variância zero (todos os valores iguais)" };
    if (syy === 0) return { r: null, motivo: "VLR_UNIT tem variância zero (todos os valores iguais)" };
    return { r: sxy / Math.sqrt(sxx * syy) };
  }

  var qtd = BASE.map(function (i) { return i.qtd; });
  var vu = BASE.map(function (i) { return i.vlr_unit; });

  // % acumulado da curva ABC, recalculado na ordem da planilha
  var total = BASE.reduce(function (s, i) { return s + i.parcela; }, 0);
  var acum = 0;
  BASE.forEach(function (i) { acum += i.parcela; i.pct_acum = acum / total * 100; });

  function preencherIndicadores() {
    el("n-registros").textContent = BASE.length + " itens com quantidade e valor unitário (linha de totais e linhas vazias fora)";
    Array.prototype.forEach.call(document.querySelectorAll(".n-base"), function (s) { s.textContent = BASE.length; });

    var md = mediana(vu), mv = media(vu), dp = desvioAmostral(vu);
    el("ind-mediana").textContent = brl(md);
    el("ind-media").textContent = brl(mv);
    el("ind-dp").textContent = brl(dp);
    el("ind-cv").textContent = num(dp / mv * 100, 1) + "%";

    var p = pearson(qtd, vu);
    if (p.r === null) {
      el("ind-pearson").textContent = "indefinido";
      el("ind-pearson-txt").textContent = "Motivo: " + p.motivo + ".";
    } else {
      el("ind-pearson").textContent = "r = " + num(p.r, 3);
      var forca = Math.abs(p.r) < 0.3 ? "muito fraca" : Math.abs(p.r) < 0.5 ? "fraca" : Math.abs(p.r) < 0.7 ? "moderada" : "forte";
      el("ind-pearson-txt").textContent = "Relação linear " + forca + (p.r < 0 ? " e negativa" : " e positiva") +
        ". Os dois atributos quase não se repetem, então faz sentido usar os dois no KNN.";
    }

    var mdq = mediana(qtd), mq = media(qtd), dpq = desvioAmostral(qtd);
    el("ind-qtd").textContent = "QTD (unidades do item, que podem ser UN, H ou L): mediana " + num(mdq, 0) +
      ", média " + num(mq, 2) + ", desvio-padrão " + num(dpq, 2) + ", CV " + num(dpq / mq * 100, 1) +
      "%. Valor total do orçamento: " + brl(total) + ".";

    var treino = {}; SPLIT.treino.forEach(function (i) { treino[i] = true; });
    var linhas = BASE.map(function (i, n) {
      return "<tr><td>" + i.linha + "</td><td>" + esc(i.codigo) + "</td><td class='desc'>" + esc(i.descricao) +
        "</td><td>" + esc(i.unidade) + "</td><td class='n'>" + num(i.qtd, 0) + "</td><td class='n'>" + num(i.vlr_unit, 2) +
        "</td><td class='n'>" + num(i.parcela, 2) + "</td><td class='n'>" + num(i.pct_acum, 2) +
        "</td><td><span class='cls cls-" + i.classe + "'>" + i.classe + "</span></td><td>" + (treino[n] ? "treino" : "teste") + "</td></tr>";
    });
    document.querySelector("#tabela-base tbody").innerHTML = linhas.join("");

    // Conferência: valores lidos na planilha (células com fórmula) x calculados aqui
    var conf = [
      ["Mediana da parcela, célula E25 =MEDIAN(F2:F20)", 1212.96, mediana(BASE.map(function (i) { return i.parcela; })), "R$"],
      ["% acumulado na linha 11, célula H11 (último item A)", 77.5615, BASE[9].pct_acum, "%"],
      ["% acumulado na linha 16, célula H16 (último item B)", 93.4862, BASE[14].pct_acum, "%"]
    ];
    document.querySelector("#conf-planilha tbody").innerHTML = conf.map(function (c) {
      var ok = Math.abs(c[1] - c[2]) < 0.01;
      var f = c[3] === "R$" ? brl : function (v) { return num(v, 2) + "%"; };
      return "<tr><td>" + c[0] + "</td><td class='n'>" + f(c[1]) + "</td><td class='n'>" + f(c[2]) +
        "</td><td class='" + (ok ? "ok" : "erro") + "'>" + (ok ? "sim" : "não") + "</td></tr>";
    }).join("");
  }

  // ---------- KNN ----------
  var treinoIdx = SPLIT.treino;
  var Xtr = treinoIdx.map(function (i) { return [BASE[i].qtd, BASE[i].vlr_unit]; });
  // StandardScaler: média e desvio populacional do treino
  var mu = [media(Xtr.map(function (r) { return r[0]; })), media(Xtr.map(function (r) { return r[1]; }))];
  var sd = [desvioPopulacional(Xtr.map(function (r) { return r[0]; })), desvioPopulacional(Xtr.map(function (r) { return r[1]; }))];
  function z(x) { return [(x[0] - mu[0]) / sd[0], (x[1] - mu[1]) / sd[1]]; }
  var Ztr = Xtr.map(z);

  function prever(x) {
    var zq = z(x);
    var dist = Ztr.map(function (zt, j) {
      var d = Math.sqrt(Math.pow(zt[0] - zq[0], 2) + Math.pow(zt[1] - zq[1], 2));
      return { idx: treinoIdx[j], d: d };
    });
    // ordena por distância; empate de distância fica na ordem do treino
    dist.sort(function (a, b) { return a.d - b.d || treinoIdx.indexOf(a.idx) - treinoIdx.indexOf(b.idx); });
    var viz = dist.slice(0, K);
    var votos = { A: 0, B: 0, C: 0 };
    viz.forEach(function (v) { votos[BASE[v.idx].classe]++; });
    // empate de votos: como no scikit-learn, vence a primeira classe em ordem alfabética
    var classe = CLASSES[0], max = -1;
    CLASSES.forEach(function (c) { if (votos[c] > max) { max = votos[c]; classe = c; } });
    var empate = CLASSES.filter(function (c) { return votos[c] === max; }).length > 1;
    return { z: zq, vizinhos: viz, votos: votos, classe: classe, empate: empate };
  }

  // Lê número aceitando vírgula ou ponto. Devolve {v} ou {erro}
  function lerNumero(texto, nome) {
    var t = (texto || "").trim();
    if (t === "") return { erro: nome + " está vazio." };
    var norm = t.replace(/\s/g, "");
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(norm)) norm = norm.replace(/\./g, "").replace(",", ".");
    else norm = norm.replace(",", ".");
    if (!/^-?\d+(\.\d+)?$/.test(norm)) return { erro: nome + " = \"" + t + "\" não é um número." };
    var v = parseFloat(norm);
    if (v <= 0) return { erro: nome + " precisa ser maior que zero (recebido: " + t + ")." };
    return { v: v };
  }

  function mostrarErro(msgs) {
    el("resultado").innerHTML = "<div class='caixa-erro' role='alert'><h3>Entrada inválida, consulta não executada</h3><ul>" +
      msgs.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") +
      "</ul><p>Corrija os campos marcados e clique em Consultar de novo.</p></div>";
    el("interp-dinamica").innerHTML = "<p class='vazio'>Sem consulta válida, nada a interpretar.</p>";
  }

  function consultar() {
    var iq = el("in-qtd"), iv = el("in-vu");
    iq.classList.remove("invalido"); iv.classList.remove("invalido");
    var a = lerNumero(iq.value, "QTD"), b = lerNumero(iv.value, "VLR_UNIT");
    var erros = [];
    if (a.erro) { erros.push(a.erro); iq.classList.add("invalido"); }
    if (b.erro) { erros.push(b.erro); iv.classList.add("invalido"); }
    if (erros.length) { mostrarErro(erros); return; }

    var x = [a.v, b.v];
    var r = prever(x);
    var sel = el("sel-item").value;
    var item = sel === "" ? null : BASE[+sel];
    if (item && (item.qtd !== x[0] || item.vlr_unit !== x[1])) item = null; // valores editados à mão

    var avisos = [];
    var minQ = Math.min.apply(null, qtd), maxQ = Math.max.apply(null, qtd);
    var minV = Math.min.apply(null, vu), maxV = Math.max.apply(null, vu);
    if (x[0] < minQ || x[0] > maxQ || x[1] < minV || x[1] > maxV)
      avisos.push("Valores fora da faixa da base (QTD de " + minQ + " a " + maxQ + "; VLR_UNIT de " + brl(minV) + " a " + brl(maxV) + "). O KNN vai responder, mas está extrapolando.");
    if (r.empate)
      avisos.push("Empate na votação. Seguindo o scikit-learn, ficou a primeira classe em ordem alfabética.");
    var noTreino = item && SPLIT.treino.indexOf(+sel) >= 0;
    if (noTreino)
      avisos.push("Este item faz parte do treino, então ele mesmo aparece como vizinho a distância 0. Para medir acerto de verdade, use um item de teste.");

    var html = "<div class='caixa-ok'>";
    html += "<p class='rotulo'>Consulta calculada agora em JavaScript (não é resultado copiado do laboratório)</p>";
    html += "<dl class='res'>";
    html += "<div><dt>Item</dt><dd>" + (item ? "linha " + item.linha + " · " + esc(item.codigo) + "<br><small>" + esc(item.descricao) + "</small>" : "valores digitados") + "</dd></div>";
    html += "<div><dt>QTD</dt><dd>" + num(x[0], x[0] % 1 ? 2 : 0) + " <small>(z = " + num(r.z[0], 3) + ")</small></dd></div>";
    html += "<div><dt>VLR_UNIT</dt><dd>" + brl(x[1]) + " <small>(z = " + num(r.z[1], 3) + ")</small></dd></div>";
    html += "<div><dt>k</dt><dd>" + K + "</dd></div>";
    html += "<div><dt>Classe prevista</dt><dd><span class='cls grande cls-" + r.classe + "'>" + r.classe + "</span> <small>votos A " + r.votos.A + " · B " + r.votos.B + " · C " + r.votos.C + "</small></dd></div>";
    if (item) html += "<div><dt>Classe na planilha</dt><dd><span class='cls cls-" + item.classe + "'>" + item.classe + "</span> " + (item.classe === r.classe ? "<span class='ok'>a previsão coincide</span>" : "<span class='erro'>a previsão erra</span>") + "</dd></div>";
    html += "</dl>";

    html += "<h3>Os 3 vizinhos mais próximos (no treino)</h3><table class='conf'><thead><tr><th>#</th><th>Linha</th><th>Descrição</th><th>QTD</th><th>VLR_UNIT</th><th>Distância (z)</th><th>Classe</th></tr></thead><tbody>";
    r.vizinhos.forEach(function (v, n) {
      var it = BASE[v.idx];
      html += "<tr><td>" + (n + 1) + "</td><td>" + it.linha + "</td><td class='desc'>" + esc(it.descricao.slice(0, 60)) + (it.descricao.length > 60 ? "..." : "") +
        "</td><td class='n'>" + num(it.qtd, 0) + "</td><td class='n'>" + num(it.vlr_unit, 2) + "</td><td class='n'>" + num(v.d, 3) +
        "</td><td><span class='cls cls-" + it.classe + "'>" + it.classe + "</span></td></tr>";
    });
    html += "</tbody></table>";
    html += "<p class='dica'>Padronização com média e desvio do treino: QTD μ = " + num(mu[0], 3) + ", σ = " + num(sd[0], 3) +
      "; VLR_UNIT μ = " + num(mu[1], 2) + ", σ = " + num(sd[1], 2) + ".</p>";
    if (avisos.length) html += "<ul class='avisos'>" + avisos.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
    html += "</div>";
    el("resultado").innerHTML = html;

    interpretar(x, r, item);
  }

  function interpretar(x, r, item) {
    var txt = {
      A: "Os itens parecidos com este no treino são itens de classe A. Vale tratar como candidato a item de alto peso no orçamento: conferir preço com fornecedores e acompanhar de perto.",
      B: "Os vizinhos são principalmente de classe B. O item parece ter peso intermediário, com controle normal, sem a prioridade dos itens A.",
      C: "Os vizinhos são de classe C. O item parece pesar pouco no total, o que sugere controle mais simples. Isso não quer dizer que pode faltar."
    }[r.classe];
    var vt = x[0] * x[1];
    var p = "<p><strong>O que a consulta sugere:</strong> " + txt + " QTD × VLR_UNIT dá " + brl(vt) +
      ", que seria " + num(vt / total * 100, 2) + "% do orçamento atual de " + brl(total) + ". Esse cálculo é só para comparação: o modelo não usa o valor total.</p>";
    if (item && item.classe !== r.classe)
      p += "<p>Aqui o modelo errou: na planilha o item é " + item.classe + ". Isso acontece porque dois itens com preço e quantidade parecidos podem ter valores totais bem diferentes, e é o total que define a classe.</p>";
    el("interp-dinamica").innerHTML = p;
  }

  // ---------- conferência com o Python ----------
  function conferirPython() {
    var mat = { A: { A: 0, B: 0, C: 0 }, B: { A: 0, B: 0, C: 0 }, C: { A: 0, B: 0, C: 0 } };
    var iguais = 0, acertos = 0;
    var linhas = SPLIT.teste.map(function (idx, n) {
      var it = BASE[idx];
      var pj = prever([it.qtd, it.vlr_unit]).classe;
      var pp = REF.teste_previsto[n];
      if (pj === pp) iguais++;
      if (pj === it.classe) acertos++;
      mat[it.classe][pj]++;
      return "<tr><td>" + it.linha + "</td><td>" + it.classe + "</td><td>" + pj + "</td><td>" + pp +
        "</td><td class='" + (pj === pp ? "ok" : "erro") + "'>" + (pj === pp ? "sim" : "não") + "</td></tr>";
    });
    document.querySelector("#conf-python tbody").innerHTML = linhas.join("");
    var acc = acertos / SPLIT.teste.length;
    var scalerOk = Math.abs(mu[0] - REF.media_scaler[0]) < 1e-9 && Math.abs(sd[1] - REF.desvio_scaler[1]) < 1e-9;
    el("conf-resumo").innerHTML = "Previsões iguais: <strong>" + iguais + " de " + SPLIT.teste.length + "</strong>. Acurácia no teste: JS " +
      num(acc, 3) + ", Python " + num(REF.acuracia_teste, 3) + ". Média e desvio do scaler " + (scalerOk ? "iguais aos do scikit-learn" : "<span class='erro'>diferentes do scikit-learn</span>") +
      ". Com só 6 itens no teste, cada erro custa 0,167 de acurácia, então esse número oscila muito.";
    var m = "<tr><th></th><th>A</th><th>B</th><th>C</th><th>Recall</th></tr>";
    CLASSES.forEach(function (c) {
      var tot = mat[c].A + mat[c].B + mat[c].C;
      m += "<tr><th>" + c + "</th><td>" + mat[c].A + "</td><td>" + mat[c].B + "</td><td>" + mat[c].C + "</td><td>" + (tot ? num(mat[c][c] / tot, 2) : "–") + "</td></tr>";
    });
    el("matriz").innerHTML = m;
  }

  // ---------- eventos ----------
  function montarSelect() {
    var s = el("sel-item");
    BASE.forEach(function (it, n) {
      var o = document.createElement("option");
      o.value = n;
      o.textContent = "Linha " + it.linha + " · " + it.descricao.slice(0, 48) + " (" + (SPLIT.treino.indexOf(n) >= 0 ? "treino" : "teste") + ")";
      s.appendChild(o);
    });
    s.addEventListener("change", function () {
      if (s.value === "") return;
      var it = BASE[+s.value];
      el("in-qtd").value = num(it.qtd, 0);
      el("in-vu").value = num(it.vlr_unit, 2).replace(/\./g, "");
    });
  }

  el("form-knn").addEventListener("submit", function (e) { e.preventDefault(); consultar(); });
  el("btn-limpar").addEventListener("click", function () {
    el("sel-item").value = ""; el("in-qtd").value = ""; el("in-vu").value = "";
    el("in-qtd").classList.remove("invalido"); el("in-vu").classList.remove("invalido");
    el("resultado").innerHTML = "<p class='vazio'>Preencha QTD e VLR_UNIT (ou escolha um item) e clique em Consultar.</p>";
    el("interp-dinamica").innerHTML = "<p class='vazio'>A leitura da consulta aparece aqui depois que você consultar um item.</p>";
  });
  el("t-valido").addEventListener("click", function () {
    var s = el("sel-item"); s.value = "4"; s.dispatchEvent(new Event("change")); consultar();
    el("knn").scrollIntoView({ behavior: "smooth" });
  });
  el("t-invalido").addEventListener("click", function () {
    el("sel-item").value = ""; el("in-qtd").value = ""; el("in-vu").value = "abc"; consultar();
    el("knn").scrollIntoView({ behavior: "smooth" });
  });

  preencherIndicadores();
  montarSelect();
  conferirPython();
})();

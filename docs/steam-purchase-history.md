# Guia: Extrair Histórico de Compras e Preços Individuais da Steam (`valor_pago` e `data_compra`)

A **Steam Web API** oficial (usada pelo Game Vault Hub para sincronizar horas jogadas, última sessão e conquistas 100%) **não expõe o histórico financeiro** (`valor_pago` e `data_compra`) por questões de privacidade da Valve.

Este guia mostra como exportar **100% do seu histórico de compras da Steam** direto do navegador (logado na sua própria sessão, **sem precisar compartilhar senha**) em **2 passos simples** — incluindo o **preço individual exato de cada jogo** mesmo quando você comprou vários títulos no mesmo carrinho ou pacote.

---

## Por que são 2 passos?

1. A página **`store.steampowered.com/account/history/`** lista todas as compras da sua conta, mas em carrinhos com vários jogos ela mostra apenas o **valor total do carrinho**.
2. O **preço individual de cada jogo** fica na página de recibo **`help.steampowered.com/pt-br/wizard/HelpWithTransaction?transid=<ID>`**.
3. Como `store.steampowered.com` e `help.steampowered.com` são subdomínios diferentes, o navegador bloqueia requisições cruzadas (CORS) entre eles — por isso rodamos um snippet em cada página.

---

## Passo 1 — Exportar o histórico completo (`steam_purchase_history.json`)

1. Acesse `https://store.steampowered.com/account/history/` logado na sua conta Steam.
2. Abra o **DevTools** (`F12`) → aba **Console**.
3. Cole o código abaixo e pressione **Enter**. Ele clica automaticamente em *"Carregar mais transações"* até chegar à primeira compra da conta e baixa `steam_purchase_history.json`:

```js
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let clicks = 0;

  while (true) {
    const btn = document.getElementById("load_more_button");
    const loading = document.getElementById("wallet_history_loading");
    if (!btn || btn.style.display === "none") break;
    if (loading && loading.style.display !== "none") {
      await sleep(600);
      continue;
    }
    btn.click();
    clicks++;
    console.log(
      `Carregando página ${clicks + 1}... (${document.querySelectorAll("tr.wallet_table_row").length} linhas)`
    );
    await sleep(1400);
  }

  const rows = [...document.querySelectorAll("tr.wallet_table_row")];
  const data = rows.map((tr) => {
    const onclick = tr.getAttribute("onclick") || "";
    const transMatch = onclick.match(/transid=(\d+)/);
    const date = tr.querySelector(".wht_date")?.textContent.replace(/\s+/g, " ").trim() || "";
    const items = [...tr.querySelectorAll(".wht_items > div")]
      .map((d) => d.textContent.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    const type = tr.querySelector(".wht_type")?.textContent.replace(/\s+/g, " ").trim() || "";
    const total = tr.querySelector(".wht_total")?.textContent.replace(/\s+/g, " ").trim() || "";
    return {
      transid: transMatch ? transMatch[1] : null,
      date,
      items,
      type,
      total,
    };
  });

  // Também imprime no Console os transids de carrinhos com múltiplos jogos para o Passo 2
  const multiCartIds = data
    .filter((tx) => {
      const typeL = tx.type.toLowerCase();
      const joinedL = tx.items.join(" ").toLowerCase();
      if (/reembolso|refund|mercado|market|compra no jogo|in-game/.test(typeL)) return false;
      if (/mercado da comunidade|vale-presente|crédito p\/ carteira|presente digital/.test(joinedL)) return false;
      if (tx.items.some((i) => /^presente enviado a\b/i.test(i))) return false;
      return tx.items.length > 1 && tx.transid;
    })
    .map((tx) => tx.transid);

  console.log(`Carrinhos múltiplos (${multiCartIds.length}) — copie para o Passo 2:`);
  console.log(JSON.stringify(multiCartIds));

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "steam_purchase_history.json";
  a.click();
  console.log(`Concluído! ${data.length} transações salvas em steam_purchase_history.json`);
})();
```

> **Dica:** ao final da execução, o próprio Console imprime a lista `multiCartIds` já filtrada (sem Mercado da Comunidade, reembolsos, compras in-game ou presentes enviados a amigos). Copie esse array `[...]` para o Passo 2!

---

## Passo 2 — Puxar o preço individual dos carrinhos múltiplos (`steam_receipts.json`)

1. Acesse `https://help.steampowered.com/pt-br/` (na mesma sessão logada da Steam).
2. Abra o **DevTools** (`F12`) → aba **Console**.
3. Cole o snippet abaixo substituindo `COLE_AQUI_OS_TRANSIDS` pelo array copiado no Passo 1 e pressione **Enter**:

```js
(async () => {
  const transIds = [
    // Cole aqui os transids impressos no Passo 1, ex.: "123433061143853204"
  ];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const parser = new DOMParser();
  const results = [];

  for (let i = 0; i < transIds.length; i++) {
    const transid = transIds[i];
    console.log(`[${i + 1}/${transIds.length}] Buscando recibo ${transid}...`);
    try {
      const res = await fetch(`/pt-br/wizard/HelpWithTransaction?transid=${transid}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const doc = parser.parseFromString(html, "text/html");
      const root = doc.querySelector("#wizard_contents") || doc.body;

      const lines = (root.innerText || root.textContent || "")
        .split(/\r?\n/)
        .map((l) => l.replace(/\s+/g, " ").trim())
        .filter(Boolean);

      results.push({ transid, lines });
    } catch (err) {
      results.push({ transid, error: String(err), lines: [] });
    }
    if (i < transIds.length - 1) await sleep(1200);
  }

  const blob = new Blob([JSON.stringify(results, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "steam_receipts.json";
  a.click();
  console.log(`Concluído! ${results.length} recibos salvos em steam_receipts.json`);
})();
```

---

## Como importar direto no Game Vault Hub (sem script manual)

A partir da versão `0.7.0`, o plugin já possui o **Importador Assistido de Compras** nativo:

1. No Obsidian, abra **Configurações → Game Vault Hub → Integrações → Compras & Recibos**.
2. Carregue `steam_purchase_history.json` (campo 1) e, opcionalmente, `steam_receipts.json` (campo 2).
3. Revise o preview interativo (matches exatos já vêm marcados, reembolsos/presentes/mercado são filtrados automaticamente e notas exclusivas de console ficam protegidas) e clique em **Aplicar**.
4. Também aceita listas JSON genéricas de outras lojas (PSN, Nuuvem, Epic, GOG) no formato `[{"title": "Alan Wake 2", "valor_pago": 129.9, "data_compra": "2025-11-28", "plataforma": "PS5"}]`.

---

## Como ler os dados extraídos e atualizar suas notas `.md`

Dentro de `steam_receipts.json`, cada recibo traz as linhas no formato exato entre `"Comprado em:"` e `"Subtotal"`:

```text
Comprado em: 20 de jun. às 8:55
Dead Space - R$ 24,90
RoboCop: Rogue City - R$ 13,99
Darksiders Genesis - R$ 6,00
Subtotal
```

Esses valores já são os **preços líquidos realmente pagos após desconto** (`valor_pago`), prontos para preencher o frontmatter das suas notas:

```yaml
data_compra: 2026-06-20
valor_pago: 24.9
```

### Cuidados recomendados ao cruzar com seu Vault
- **Não sobrescreva notas de console:** se você tem um jogo no PS4/Xbox e também comprou na Steam, aplique `valor_pago`/`data_compra` apenas na nota marcada com `plataforma: Steam` (ou `PC`).
- **Ignore reembolsos e presentes enviados:** filtre transações com tipo `Reembolso` ou item `"Presente enviado a ..."` para não inflar seus gastos.
- **Não duplique pacotes:** quando um jogo base vem acompanhado de uma edição clássica ou expansão na mesma compra, registre o valor apenas no item principal (e opcionalmente só `data_compra` nos extras).
- **Segurança:** após aplicar os valores nas notas, apague `steam_purchase_history.json` e `steam_receipts.json` do Vault para não manter arquivos financeiros temporários soltos.

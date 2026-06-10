const express = require('express');
const app = express();

// ─── Middlewares ───────────────────────────────────────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));

// ─── Banco de dados em memória ─────────────────────────────────────────────────
const empresas = [];

// ═══════════════════════════════════════════════════════════════════════════════
// FASE 2 — Cadastro de Empresa
// ═══════════════════════════════════════════════════════════════════════════════

// POST /empresa — cadastra nova empresa
app.post('/empresa', (req, res) => {
  const { nome, cnpj, endereco, culinaria, taxaEntrega } = req.body;

  if (!nome || !cnpj || !endereco || !culinaria || !taxaEntrega) {
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios.' });
  }

  const novaEmpresa = {
    id: Date.now(),
    nome,
    cnpj,
    endereco,
    culinaria,
    taxaEntrega: parseFloat(taxaEntrega),
    produtos: []
  };

  empresas.push(novaEmpresa);
  res.status(201).json({ mensagem: 'Empresa cadastrada com sucesso!', empresa: novaEmpresa });
});

// GET /empresas — lista todas as empresas
app.get('/empresas', (req, res) => {
  res.json(empresas);
});

// ═══════════════════════════════════════════════════════════════════════════════
// FASE 3 — Cadastro de Produtos
// ═══════════════════════════════════════════════════════════════════════════════

// POST /produto/:empresaId — adiciona produto a uma empresa
app.post('/produto/:empresaId', (req, res) => {
  const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));

  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }

  const { nome, descricao, preco, categoria } = req.body;

  if (!nome || !descricao || !preco || !categoria) {
    return res.status(400).json({ erro: 'Todos os campos do produto são obrigatórios.' });
  }

  const produto = {
    id: Date.now(),
    nome,
    descricao,
    preco: parseFloat(preco),
    categoria,
    disponivel: true
  };

  empresa.produtos.push(produto);
  res.status(201).json({ mensagem: 'Produto cadastrado com sucesso!', produto });
});

// GET /produtos/:empresaId — lista produtos de uma empresa
app.get('/produtos/:empresaId', (req, res) => {
  const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));

  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }

  res.json(empresa.produtos);
});

// PATCH /produto/:empresaId/:produtoId/disponibilidade — alterna disponibilidade
app.patch('/produto/:empresaId/:produtoId/disponibilidade', (req, res) => {
  const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));
  if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada.' });

  const produto = empresa.produtos.find(p => p.id === parseInt(req.params.produtoId));
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });

  produto.disponivel = !produto.disponivel;
  res.json({ mensagem: `Produto "${produto.nome}" agora está ${produto.disponivel ? 'disponível' : 'indisponível'}.`, produto });
});

// ═══════════════════════════════════════════════════════════════════════════════
// FASE 4 — Relatórios com map, filter, reduce e for...of
// ═══════════════════════════════════════════════════════════════════════════════

// GET /relatorio/cardapio/:empresaId — usa .map()
// Retorna nome, preço formatado em R$ e categoria de cada produto
app.get('/relatorio/cardapio/:empresaId', (req, res) => {
  const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));

  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }

  const cardapio = empresa.produtos.map(p => ({
    nome: p.nome,
    preco: `R$ ${p.preco.toFixed(2)}`,
    categoria: p.categoria,
    disponivel: p.disponivel
  }));

  res.json({ empresa: empresa.nome, cardapio });
});

// GET /relatorio/categoria/:empresaId/:categoria — usa .filter()
// Retorna apenas produtos disponíveis de uma categoria específica
app.get('/relatorio/categoria/:empresaId/:categoria', (req, res) => {
  const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));

  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }

  const categoriaFiltrada = req.params.categoria.toLowerCase();

  const produtos = empresa.produtos.filter(
    p => p.categoria.toLowerCase() === categoriaFiltrada && p.disponivel === true
  );

  res.json({
    empresa: empresa.nome,
    categoria: req.params.categoria,
    totalEncontrados: produtos.length,
    produtos
  });
});

// GET /relatorio/total/:empresaId — usa .reduce()
// Calcula o valor total somando os preços de todos os produtos
app.get('/relatorio/total/:empresaId', (req, res) => {
  const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));

  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }

  const total = empresa.produtos.reduce((acc, p) => acc + p.preco, 0);

  res.json({
    empresa: empresa.nome,
    totalProdutos: empresa.produtos.length,
    valorTotalCardapio: `R$ ${total.toFixed(2)}`
  });
});

// GET /relatorio/resumo — usa for...of
// Monta resumo de todas as empresas: nome, qtd produtos e preço médio
app.get('/relatorio/resumo', (req, res) => {
  const resumo = [];

  for (const empresa of empresas) {
    const total = empresa.produtos.reduce((acc, p) => acc + p.preco, 0);
    const media = empresa.produtos.length > 0 ? total / empresa.produtos.length : 0;

    resumo.push({
      id: empresa.id,
      empresa: empresa.nome,
      culinaria: empresa.culinaria,
      totalProdutos: empresa.produtos.length,
      precoMedio: `R$ ${media.toFixed(2)}`
    });
  }

  res.json(resumo);
});

// ═══════════════════════════════════════════════════════════════════════════════
// FASE 5 — Desafio Final: Simulação de Pedido
// ═══════════════════════════════════════════════════════════════════════════════

// POST /pedido — processa um pedido combinando filter, map e reduce
app.post('/pedido', (req, res) => {
  const { empresaId, produtoIds } = req.body;

  if (!empresaId || !produtoIds || !Array.isArray(produtoIds) || produtoIds.length === 0) {
    return res.status(400).json({ erro: 'Informe empresaId e um array de produtoIds.' });
  }

  const empresa = empresas.find(e => e.id === parseInt(empresaId));
  if (!empresa) {
    return res.status(404).json({ erro: 'Empresa não encontrada.' });
  }

  // Bônus: filtra apenas produtos disponíveis cujos IDs estão no pedido
  const itensSelecionados = empresa.produtos.filter(
    p => produtoIds.map(Number).includes(p.id) && p.disponivel === true
  );

  if (itensSelecionados.length === 0) {
    return res.status(400).json({ erro: 'Nenhum produto disponível encontrado para os IDs informados.' });
  }

  // .map() — gera lista do pedido com nome e preço
  const itensPedido = itensSelecionados.map(p => ({
    nome: p.nome,
    preco: p.preco,
    precoFormatado: `R$ ${p.preco.toFixed(2)}`
  }));

  // .reduce() — calcula subtotal
  const subtotal = itensSelecionados.reduce((acc, p) => acc + p.preco, 0);
  const taxaEntrega = empresa.taxaEntrega;
  const total = subtotal + taxaEntrega;

  res.status(201).json({
    mensagem: 'Pedido realizado com sucesso! 🛵',
    empresa: empresa.nome,
    itens: itensPedido,
    subtotal: `R$ ${subtotal.toFixed(2)}`,
    taxaEntrega: `R$ ${taxaEntrega.toFixed(2)}`,
    totalFinal: `R$ ${total.toFixed(2)}`
  });
});

// ─── Inicialização ─────────────────────────────────────────────────────────────
app.listen(3000, () => {
  console.log('🍔 QuickBite rodando em http://localhost:3000');
});
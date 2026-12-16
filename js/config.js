// =========================================================================
// CONFIGURAÇÃO CENTRAL DO SISTEMA (PORTFÓLIO DEMO vs. PRODUÇÃO REAL)
// =========================================================================

const SISTEMA_CONFIG = {
  // Use 'demo' para o portfólio da AURORA (salva localmente no navegador).
  // Use 'firebase' para clientes reais hospedados no Cloudflare Pages.
  modo: 'demo',

  // Identificador único desta loja (evita conflito entre demos diferentes)
  lojaId: 'brasa-urbana-pro-v1',

  // Credenciais exibidas apenas na tela de login quando modo === 'demo'
  demoLogin: {
    email: 'admin@brasaurbana.com',
    senha: '123456'
  },

  // Preencha apenas quando modo === 'firebase' (criado no console.firebase.google.com)
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  }
};

// =========================================================================
// DADOS INICIAIS DO ESTABELECIMENTO E CARDÁPIO (SEED)
// =========================================================================
const DADOS_INICIAIS = {
  loja: {
    nome: 'Brasa Urbana',
    tagline: 'Hamburgueria Artesanal na Brasa',
    siglaLogo: 'BU',
    logoUrl: '',
    enderecoTexto: 'Av. Central, 480 — Centro',
    enderecoMapaUrl: 'https://maps.google.com/?q=Av.+Central,+480',
    instagramUrl: 'https://instagram.com/',
    whatsappNumero: '5500000000000',
    whatsappMensagem: 'Olá! Estava vendo o cardápio digital da Brasa Urbana e gostaria de fazer um pedido.',
    horarioResumo: 'Ter a Dom • 18h às 23h30 (Sex e Sáb até 00h30)',
    horarios: {
      0: { abre: '18:00', fecha: '23:30' },
      1: null,
      2: { abre: '18:00', fecha: '23:30' },
      3: { abre: '18:00', fecha: '23:30' },
      4: { abre: '18:00', fecha: '23:30' },
      5: { abre: '18:00', fecha: '00:30' },
      6: { abre: '18:00', fecha: '00:30' }
    }
  },

  categorias: [
    {
      id: 'burgers',
      nome: 'Burgers Artesanais',
      descricao: 'Blend bovino 160g grelhado na brasa e servido no pão brioche selado.'
    },
    {
      id: 'combos',
      nome: 'Combos',
      descricao: 'Lanche + fritas individuais + refrigerante lata com preço especial.'
    },
    {
      id: 'porcoes',
      nome: 'Porções',
      descricao: 'Ideais para dividir na mesa enquanto o burger sai da brasa.'
    },
    {
      id: 'bebidas',
      nome: 'Bebidas',
      descricao: 'Sodas artesanais, sucos e refrigerantes bem gelados.'
    },
    {
      id: 'sobremesas',
      nome: 'Sobremesas',
      descricao: 'Para encerrar a experiência com chave de ouro.'
    }
  ],

  adicionais: [
    { id: 'ext-bacon', nome: 'Bacon crocante (4 fatias)', preco: 6.00 },
    { id: 'ext-cheddar', nome: 'Cheddar cremoso extra', preco: 5.00 },
    { id: 'ext-carne', nome: 'Hambúrguer artesanal 160g extra', preco: 12.00 },
    { id: 'ext-cebola', nome: 'Cebola caramelizada no shoyu', preco: 4.50 },
    { id: 'ext-maionese', nome: 'Potinho de maionese defumada', preco: 3.50 },
    { id: 'ext-jalapeno', nome: 'Pimenta jalapeño em conserva', preco: 3.00 }
  ],

  itens: [
    {
      id: 'item-1',
      categoriaId: 'burgers',
      nome: 'Brasa Clássico',
      preco: 32.90,
      descricaoCurta: 'Blend 160g na brasa, queijo prato derretido, alface americana, tomate e maionese defumada.',
      ingredientes: [
        'Pão brioche selado na manteiga',
        'Blend bovino artesanal 160g',
        'Queijo prato duplo',
        'Alface americana e tomate italiano',
        'Maionese defumada da casa'
      ],
      imagem: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80',
      badges: ['Mais Pedido', 'Artesanal'],
      esgotado: false,
      permiteAdicionais: true
    },
    {
      id: 'item-2',
      categoriaId: 'burgers',
      nome: 'Duplo Cheddar & Bacon',
      preco: 39.90,
      descricaoCurta: 'Dois smash burgers 100g, cheddar inglês cremoso, tiras de bacon crocante e cebola caramelizada.',
      ingredientes: [
        'Pão brioche macio',
        '2x Smash burger bovino 100g',
        'Creme de cheddar inglês',
        'Bacon defumado em tiras',
        'Cebola caramelizada'
      ],
      imagem: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=640&q=80',
      badges: ['Mais Pedido', 'Promoção'],
      esgotado: false,
      permiteAdicionais: true
    },
    {
      id: 'item-3',
      categoriaId: 'burgers',
      nome: 'Diablo Jalapeño',
      preco: 36.50,
      descricaoCurta: 'Blend 160g, mussarela empanada, pimenta jalapeño, bacon e geleia artesanal de pimenta.',
      ingredientes: [
        'Pão australiano',
        'Blend bovino artesanal 160g',
        'Disco de mussarela empanada',
        'Pimenta jalapeño e bacon crocante',
        'Geleia de pimenta dedo-de-moça'
      ],
      imagem: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=640&q=80',
      badges: ['Picante', 'Novidade'],
      esgotado: false,
      permiteAdicionais: true
    },
    {
      id: 'item-4',
      categoriaId: 'burgers',
      nome: 'Costela 12 Horas',
      preco: 42.90,
      descricaoCurta: 'Costela bovina desfiada e defumada lentamente, queijo coalho grelhado e barbecue da casa.',
      ingredientes: [
        'Pão brioche artesanal',
        'Costela bovina defumada por 12h',
        'Queijo coalho tostado na chapa',
        'Cebola roxa marinada e barbecue rústico'
      ],
      imagem: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=640&q=80',
      badges: ['Artesanal'],
      esgotado: true,
      permiteAdicionais: true
    },
    {
      id: 'item-5',
      categoriaId: 'combos',
      nome: 'Combo Brasa Clássico',
      preco: 45.90,
      descricaoCurta: '1 Brasa Clássico + Batata frita individual (150g) + Refrigerante lata 350ml.',
      ingredientes: [
        'Brasa Clássico completo',
        'Batata frita palito crocante 150g',
        'Refrigerante lata 350ml à escolha'
      ],
      imagem: 'https://images.unsplash.com/photo-1610440042657-612c34d95e9f?auto=format&fit=crop&w=640&q=80',
      badges: ['Mais Pedido', 'Promoção'],
      esgotado: false,
      permiteAdicionais: true
    },
    {
      id: 'item-6',
      categoriaId: 'porcoes',
      nome: 'Batata Rústica com Alecrim',
      preco: 24.90,
      descricaoCurta: '400g de batatas com casca temperadas com páprica defumada e alecrim. Acompanha maionese.',
      ingredientes: [
        '400g de batatas rústicas crocantes',
        'Páprica defumada, sal marinho e alecrim',
        'Maionese defumada da casa'
      ],
      imagem: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=640&q=80',
      badges: ['Vegetariano'],
      esgotado: false,
      permiteAdicionais: true
    },
    {
      id: 'item-7',
      categoriaId: 'bebidas',
      nome: 'Soda Italiana de Frutas Vermelhas',
      preco: 13.90,
      descricaoCurta: 'Água com gás, xarope artesanal de morango e amora, gelo e folha de hortelã (400ml).',
      ingredientes: [
        'Água com gás bem gelada',
        'Xarope artesanal de frutas vermelhas',
        'Gelo filtrado e hortelã fresca'
      ],
      imagem: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=640&q=80',
      badges: ['Novidade'],
      esgotado: false,
      permiteAdicionais: false
    },
    {
      id: 'item-8',
      categoriaId: 'sobremesas',
      nome: 'Brownie Quente com Sorvete',
      preco: 21.90,
      descricaoCurta: 'Brownie artesanal de chocolate meio amargo com bola de sorvete de creme e calda quente.',
      ingredientes: [
        'Brownie artesanal 50% cacau servido morno',
        '1 bola de sorvete de creme',
        'Calda quente de chocolate'
      ],
      imagem: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=640&q=80',
      badges: ['Artesanal'],
      esgotado: false,
      permiteAdicionais: false
    }
  ]
};
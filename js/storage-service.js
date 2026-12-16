// =========================================================================
// CAMADA DE PERSISTÊNCIA, AUTENTICAÇÃO E SINCRONIZAÇÃO EM TEMPO REAL
// =========================================================================

const StorageService = (() => {
  const STORAGE_KEY = `aurora_cardapio_${SISTEMA_CONFIG.lojaId}`;
  const AUTH_SESSION_KEY = `aurora_session_${SISTEMA_CONFIG.lojaId}`;
  const listeners = new Set();
  const authListeners = new Set();

  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;

  // Inicializa Firebase apenas se modo === 'firebase' e SDK carregado
  function initFirebaseIfNeeded() {
    if (SISTEMA_CONFIG.modo !== 'firebase') return false;
    if (fbDb) return true;
    if (typeof firebase === 'undefined') {
      console.error('SDK do Firebase não encontrado.');
      return false;
    }
    fbApp = firebase.apps.length
      ? firebase.app()
      : firebase.initializeApp(SISTEMA_CONFIG.firebase);
    fbAuth = firebase.auth();
    fbDb = firebase.firestore();
    return true;
  }

  // Clona profundamente o objeto inicial para evitar mutações acidentais
  function clonarPadrao() {
    return JSON.parse(JSON.stringify(DADOS_INICIAIS));
  }

  // Carrega dados locais (com fallback para DADOS_INICIAIS)
  function lerLocal() {
    try {
      const bruto = localStorage.getItem(STORAGE_KEY);
      if (!bruto) {
        const inicial = clonarPadrao();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inicial));
        return inicial;
      }
      return JSON.parse(bruto);
    } catch (erro) {
      console.warn('Erro ao ler localStorage, usando padrão:', erro);
      return clonarPadrao();
    }
  }

  function notificarOuvintes(dados) {
    listeners.forEach((callback) => callback(dados));
  }

  function notificarAuth(usuario) {
    authListeners.forEach((callback) => callback(usuario));
  }

  // Escuta alterações feitas em outra aba (ex.: admin.html aberto ao lado de index.html)
  if (SISTEMA_CONFIG.modo === 'demo') {
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        notificarOuvintes(JSON.parse(event.newValue));
      }
    });
  }

  return {
    // Assina atualizações em tempo real do cardápio
    observarCardapio(callback) {
      listeners.add(callback);

      if (SISTEMA_CONFIG.modo === 'firebase' && initFirebaseIfNeeded()) {
        const docRef = fbDb.collection('cardapios').doc(SISTEMA_CONFIG.lojaId);
        return docRef.onSnapshot(async (snap) => {
          if (!snap.exists) {
            const inicial = clonarPadrao();
            await docRef.set(inicial);
            callback(inicial);
          } else {
            callback(snap.data());
          }
        });
      }

      callback(lerLocal());
      return () => listeners.delete(callback);
    },

    // Salva todo o estado atualizado do cardápio
    async salvarCardapio(novosDados) {
      if (SISTEMA_CONFIG.modo === 'firebase' && initFirebaseIfNeeded()) {
        const docRef = fbDb.collection('cardapios').doc(SISTEMA_CONFIG.lojaId);
        await docRef.set(novosDados);
        return;
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(novosDados));
      notificarOuvintes(novosDados);
    },

    // Restaura o cardápio padrão de demonstração
    async restaurarPadrao() {
      const padrao = clonarPadrao();
      await this.salvarCardapio(padrao);
      return padrao;
    },

    // ================= AUTENTICAÇÃO DO PAINEL =================
    observarAuth(callback) {
      if (SISTEMA_CONFIG.modo === 'firebase' && initFirebaseIfNeeded()) {
        return fbAuth.onAuthStateChanged((user) => {
          callback(user ? { email: user.email } : null);
        });
      }

      authListeners.add(callback);
      const sessao = sessionStorage.getItem(AUTH_SESSION_KEY);
      callback(sessao ? JSON.parse(sessao) : null);
      return () => authListeners.delete(callback);
    },

    async entrar(email, senha) {
      if (SISTEMA_CONFIG.modo === 'firebase' && initFirebaseIfNeeded()) {
        const cred = await fbAuth.signInWithEmailAndPassword(email, senha);
        return { email: cred.user.email };
      }

      const demo = SISTEMA_CONFIG.demoLogin;
      if (
        email.trim().toLowerCase() === demo.email.toLowerCase() &&
        senha === demo.senha
      ) {
        const usuario = { email: demo.email };
        sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(usuario));
        notificarAuth(usuario);
        return usuario;
      }
      throw new Error('E-mail ou senha inválidos.');
    },

    async sair() {
      if (SISTEMA_CONFIG.modo === 'firebase' && initFirebaseIfNeeded()) {
        await fbAuth.signOut();
        return;
      }
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      notificarAuth(null);
    },

    async recuperarSenha(email) {
      if (!email || !email.includes('@')) {
        throw new Error('Digite um endereço de e-mail válido.');
      }
      if (SISTEMA_CONFIG.modo === 'firebase' && initFirebaseIfNeeded()) {
        await fbAuth.sendPasswordResetEmail(email.trim());
        return 'Enviamos um link de redefinição para o seu e-mail.';
      }
      return `Modo Demonstração ativo: em produção, um link oficial de redefinição seria enviado para ${email.trim()}. Para testar agora, use ${SISTEMA_CONFIG.demoLogin.email} e senha ${SISTEMA_CONFIG.demoLogin.senha}.`;
    }
  };
})();
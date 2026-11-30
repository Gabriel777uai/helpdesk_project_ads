const loginForm = document.querySelector('#loginForm');
const loginError = document.querySelector('#loginError');
const loginButton = loginForm.querySelector('button[type="submit"]');

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginError.hidden = true;
  loginButton.disabled = true;
  loginButton.textContent = 'Verificando...';

  try {
    const response = await fetch('./mocks/data.json');
    if (!response.ok) throw new Error(`Falha ao carregar os usuários (${response.status}).`);

    const data = await response.json();
    if (!Array.isArray(data.user)) throw new Error('O arquivo de usuários tem um formato inválido.');

    const formData = new FormData(loginForm);
    const identifier = String(formData.get('identifier')).trim().toLowerCase();
    const password = String(formData.get('password'));
    const user = data.user.find(account =>
      (String(account.username || '').toLowerCase() === identifier ||
        String(account.email || '').toLowerCase() === identifier) &&
      account.pass === password
    );

    if (!user) {
      loginError.textContent = 'Usuário ou senha inválidos.';
      loginError.hidden = false;
      return;
    }

    sessionStorage.setItem('os-current-user', user.email);
    window.location.assign('index.html');
  } catch (error) {
    console.error('Não foi possível carregar os dados de acesso.', error);
    loginError.textContent = 'Não foi possível carregar os dados de acesso. Abra o projeto por um servidor local e tente novamente.';
    loginError.hidden = false;
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = 'Entrar';
  }
});

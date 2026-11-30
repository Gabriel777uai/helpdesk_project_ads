const storageKey = 'os-chamados-v1';
const sessionEmail = sessionStorage.getItem('os-current-user');
const appError = document.querySelector('#appError');

if (!sessionEmail) {
  window.location.replace('login.html');
} else {
  initializeApp(sessionEmail).catch(error => {
    console.error('Não foi possível inicializar a central de chamados.', error);
    appError.textContent = error.message || 'Não foi possível carregar os dados do sistema.';
    appError.hidden = false;
    document.querySelector('#newButton').disabled = true;
  });
}

async function initializeApp(email) {
  const response = await fetch('./mocks/data.json');
  if (!response.ok) throw new Error(`Falha ao carregar os dados (${response.status}).`);

  const data = await response.json();
  const currentUser = Array.isArray(data.user)
    ? data.user.find(user => String(user.email).toLowerCase() === email.toLowerCase())
    : null;
  const role = currentUser && data.roles && data.roles[currentUser.role];

  if (!currentUser || !role || !role.permissions) {
    sessionStorage.removeItem('os-current-user');
    window.location.replace('login.html');
    return;
  }

  const permissions = role.permissions;
  const departmentConfig = data.departmentByCargo && data.departmentByCargo[currentUser.cargo];
  const department = departmentConfig && typeof departmentConfig.department === 'string'
    ? departmentConfig.department
    : currentUser.cargo;
  const getTicketStatus = ticket => {
    if (ticket.status === 'in_progress' || ticket.status === 'closed') return ticket.status;
    return ticket.closed ? 'closed' : 'open';
  };
  let tickets = loadTickets();
  let selectedTicket = null;

  const ticketList = document.querySelector('#ticketList');
  const ticketDialog = document.querySelector('#ticketDialog');
  const noteDialog = document.querySelector('#noteDialog');
  const newButton = document.querySelector('#newButton');
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const save = () => localStorage.setItem(storageKey, JSON.stringify(tickets));

  document.querySelector('#userName').textContent = currentUser.name;
  document.querySelector('#userCargo').textContent = `${department} · ${currentUser.cargo}`;
  document.querySelector('#roleLabel').textContent = role.label;
  document.querySelector('#helloRole').textContent = currentUser.name.split(' ')[0];
  newButton.hidden = !permissions.openTicket;
  document.querySelector('#permissionNotice').hidden = permissions.openTicket;
  newButton.disabled = !permissions.openTicket;

  function loadTickets() {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return [];
    try {
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) throw new Error('O armazenamento de chamados não contém uma lista.');
      return parsed.map(ticket => {
        if (!ticket || typeof ticket !== 'object') return ticket;
        const ticketWithoutLegacyFields = { ...ticket, status: getTicketStatus(ticket) };
        delete ticketWithoutLegacyFields.closed;
        delete ticketWithoutLegacyFields.priority;
        return ticketWithoutLegacyFields;
      });
    } catch (error) {
      console.error('Não foi possível ler os chamados salvos.', error);
      throw new Error('Os chamados salvos no navegador estão inválidos. Corrija os dados locais para continuar.');
    }
  }

  function render() {
    document.querySelector('#openCount').textContent = tickets.filter(ticket => getTicketStatus(ticket) !== 'closed').length;
    document.querySelector('#closedCount').textContent = tickets.filter(ticket => getTicketStatus(ticket) === 'closed').length;
    const query = document.querySelector('#searchInput').value.toLowerCase();
    const visible = tickets.filter(ticket => `${ticket.title} ${ticket.category} ${ticket.description} ${ticket.department || ''} ${ticket.cargo || ''}`.toLowerCase().includes(query));
    ticketList.innerHTML = visible.length ? visible.map(ticket => {
      const status = getTicketStatus(ticket);
      const statusLabels = { open: 'Aberto', in_progress: 'Em andamento', closed: 'Finalizado' };
      return `
        <article class="ticket"><div><h3 class="ticket-title">${escapeHtml(ticket.title)}</h3>
          <div class="ticket-meta"><span>#${ticket.id}</span><span>${escapeHtml(ticket.category)}</span><span>${escapeHtml(ticket.date)}</span>${ticket.department || ticket.cargo ? `<span>${escapeHtml(ticket.department || ticket.cargo)}</span>` : ''}</div>
          <p class="ticket-desc">${escapeHtml(ticket.description)}</p>${ticket.note ? `<div class="ticket-note"><strong>Observação de encerramento:</strong> ${escapeHtml(ticket.note)}</div>` : ''}</div>
          <div class="ticket-actions"><span class="badge ${status}">${statusLabels[status]}</span>
          ${permissions.closeTicket && status === 'open' ? `<button class="start-button" data-start="${ticket.id}">Iniciar atendimento</button>` : ''}
          ${permissions.closeTicket && status !== 'closed' ? `<button class="finish-button" data-finish="${ticket.id}">Finalizar</button>` : ''}</div></article>`;
    }).join('') : '<div class="empty"><strong>Nenhum chamado por aqui</strong>Abra um chamado para começar ou ajuste sua busca.</div>';
  }

  newButton.addEventListener('click', () => {
    if (permissions.openTicket) ticketDialog.showModal();
  });
  document.querySelector('#logoutButton').addEventListener('click', () => {
    sessionStorage.removeItem('os-current-user');
    window.location.assign('login.html');
  });
  document.querySelector('#closeDialog').addEventListener('click', () => ticketDialog.close());
  document.querySelector('#cancelDialog').addEventListener('click', () => ticketDialog.close());
  document.querySelector('#closeNote').addEventListener('click', () => noteDialog.close());
  document.querySelector('#cancelNote').addEventListener('click', () => noteDialog.close());
  document.querySelector('#searchInput').addEventListener('input', render);

  document.querySelector('#ticketForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!permissions.openTicket) return;
    const formData = new FormData(event.currentTarget);
    tickets.unshift({
      id: Date.now().toString().slice(-6),
      title: String(formData.get('title')).trim(),
      description: String(formData.get('description')).trim(),
      category: formData.get('category'),
      department,
      cargo: currentUser.cargo,
      requester: currentUser.email,
      date: new Date().toLocaleDateString('pt-BR'),
      status: 'open',
      note: ''
    });
    save();
    event.currentTarget.reset();
    ticketDialog.close();
    render();
  });

  ticketList.addEventListener('click', event => {
    if (!permissions.closeTicket) return;

    const startButton = event.target.closest('[data-start]');
    if (startButton) {
      const ticket = tickets.find(item => item.id === startButton.dataset.start);
      if (!ticket || getTicketStatus(ticket) !== 'open') return;
      ticket.status = 'in_progress';
      save();
      render();
      return;
    }

    const button = event.target.closest('[data-finish]');
    if (!button) return;
    selectedTicket = button.dataset.finish;
    noteDialog.showModal();
  });

  document.querySelector('#noteForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!permissions.closeTicket) return;
    const ticket = tickets.find(item => item.id === selectedTicket);
    if (ticket && getTicketStatus(ticket) !== 'closed') {
      ticket.note = String(new FormData(event.currentTarget).get('note')).trim();
      ticket.status = 'closed';
      save();
    }
    event.currentTarget.reset();
    noteDialog.close();
    render();
  });

  render();
}

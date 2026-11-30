# Relatório de alterações — Sistema de O/S

## Arquivos criados

- `index.html`: página principal da central, resumo de chamados, lista e formulários para abrir e finalizar solicitações.
- `style.css`: aparência responsiva em branco e verde claro, com componentes simples e legíveis.
- `script.js`: criação, busca, contagem, finalização e armazenamento local dos chamados.

## Funcionalidades

- Login por username ou e-mail, consultando usuários e senhas em `mocks/data.json` pela Fetch API.
- Perfil e permissões carregados de acordo com o role do usuário autenticado.
- Departamento identificado pela configuração de cada cargo em `departmentByCargo`.
- Usuário pode abrir chamados com assunto, descrição e categoria.
- Admin pode iniciar o atendimento e finalizar chamados após registrar uma observação de encerramento.
- Chamados finalizados continuam visíveis com o registro da observação.
- Busca por assunto, categoria ou descrição e contadores de chamados abertos e finalizados.
- Chamados salvos no `localStorage`; a autenticação é apenas demonstrativa e não usa um backend.
- Layout adaptado para celular e computador, com textos e cores discretos.

## Como usar

Sirva a pasta do projeto por um servidor local e abra `login.html`. O `fetch` não funciona quando as páginas são abertas diretamente como arquivos `file://`. Use os usernames ou e-mails e senhas existentes em `mocks/data.json`; a sessão dura até sair ou fechar a aba.

## Observação sobre acesso

As credenciais e permissões estão em arquivos acessíveis pelo navegador. Esta implementação serve apenas para demonstração e não protege os dados; autenticação e autorização reais exigem validação em um servidor.

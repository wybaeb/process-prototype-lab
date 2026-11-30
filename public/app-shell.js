// Product navigation is intentionally separate from the component gallery.
export function appShell() {
  const nav = [['grid','Обзор','overview'],['inbox','Заявки','requests'],['activity','История изменений','activity']];
  document.body.innerHTML = `
    <a class="skip" href="#main">К содержимому</a>
    <aside class="sidebar">
      <a class="brand" href="index.html"><span class="brandmark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>FORMA<small>WORKSPACE</small></span></a>
      <div class="nav-label">Рабочее пространство</div>
      <nav aria-label="Основная навигация">${nav.map(([icon,title,view],i)=>`<button class="nav-item ${i?'':'active'}" data-view="${view}"><span data-icon="${icon}"></span>${title}</button>`).join('')}</nav>
      <div class="sidebar-bottom"><div class="profile"><span class="avatar">ОП</span><div>Оператор процесса<br><small>Работа с заявками</small></div></div></div>
    </aside>
    <button class="backdrop-nav" aria-label="Закрыть навигацию"></button>
    <div class="workspace">
      <header class="topbar">
        <div class="row"><button class="icon-btn menu-toggle" data-menu aria-label="Открыть навигацию" aria-expanded="false"><span data-icon="menu"></span></button><div class="breadcrumbs"><span>Рабочее пространство</span><span data-icon="chevronRight"></span><strong id="breadcrumb">Обзор</strong></div></div>
        <div class="topbar-actions"><button class="btn ghost small" data-open="command-dialog" aria-label="Быстрый поиск"><span data-icon="search"></span><span class="topbar-search-label">Найти заявку</span><kbd class="keycap">/</kbd></button><button class="icon-btn tooltip" data-tip="История изменений" id="activity-button" aria-label="История изменений"><span data-icon="bell"></span></button><span class="avatar" aria-label="Оператор">ОП</span></div>
      </header>
      <main class="main" id="main"></main>
    </div><div id="dialogs"></div>`;
}

// The menu on a phone. The browser opens and closes it with the burger button, Escape and Back. It also closes after a click on
// a link, and when the window becomes wide (a phone turned on its side), where the links are in the header
const menu = document.querySelector('.menu');
const closeMenu = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
if (menu.showPopover) {
  // While the menu goes back, and a moment later, the header changes without its own fade (home.css)
  const top = menu.closest('.top');
  let timer;
  menu.addEventListener('beforetoggle', e => {
    clearTimeout(timer);
    const closing = e.newState === 'closed';
    top.classList.toggle('still', closing);
    top.classList.toggle('quick', closing);
    if (closing) timer = setTimeout(() => {
      top.classList.remove('still');
      timer = setTimeout(() => top.classList.remove('quick'), 100);
    }, 350); // the time of the menu in site.css
  });
  // The picture behind the menu is ready before the first click, but the page itself comes first
  const picture = document.querySelector('.back img'), phone = matchMedia('(max-width: 820px)');
  const prepare = () => { if (phone.matches) picture.loading = 'eager'; };
  if (document.readyState === 'complete') prepare(); else addEventListener('load', prepare);
  menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  matchMedia('(min-width: 821px)').addEventListener('change', closeMenu);
}

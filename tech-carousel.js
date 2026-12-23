const windowElement = document.querySelector('.tech-window');
const track = windowElement.querySelector('.tech-track');
const list = track.firstElementChild;
const copy = list.cloneNode(true);

copy.classList.add('tech-copy');
copy.setAttribute('aria-hidden', 'true');
track.append(copy);
windowElement.style.setProperty('--tech-count', list.children.length);
windowElement.classList.add('tech-auto');

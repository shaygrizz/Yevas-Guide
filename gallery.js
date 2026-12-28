const gallery = (() => {
  const dialog = document.createElement('dialog')
  dialog.className = 'photo-viewer'
  dialog.setAttribute('aria-label', 'Day photos')
  dialog.innerHTML = `
    <div class="photo-top"><span></span><button aria-label="Close photos" autofocus>×</button></div>
    <div class="photo-track"></div>
    <div class="photo-bottom">
      <button aria-label="Previous photo">‹</button>
      <strong aria-live="polite"></strong>
      <button aria-label="Next photo">›</button>
    </div>`
  document.body.append(dialog)
  const track = dialog.querySelector('.photo-track')
  const [close, prev, next] = dialog.querySelectorAll('button')
  let slides = [], index = 0
  const pictures = step => stopPhotos[step[1]] || []

  // Pick the landmark that best represents each day, independent of stop order.
  const covers = [
    'Shinobazu Pond', 'Ueno Park', 'Chidori-ga-fuchi', 'Meguro River bridges',
    'Ninenzaka', 'Kinkaku-ji', 'Bamboo Grove', 'Fushimi Inari Taisha',
    'Nanzen-ji', 'Dotonbori', 'Osaka Castle Park', 'Nara Park',
    'Nozomi towards Tokyo', 'Departures'
  ]
  function cover(d, i) {
    const stop = d.steps.find(s => s[1].includes(covers[i]) && pictures(s).length)
    return stop
      ? `<img class="day-photo" loading="lazy" decoding="async" alt="" src="${pictures(stop)[0]}">`
      : '<span class="arrow">&#8250;</span>'
  }

  function rail(d, i) {
    const tiles = d.steps.map((step,k) => {
      const src = pictures(step)[0]
      if (!src) return ''
      return `<button onclick="gallery.open(${i},${k})">
        <img src="${src}" alt="" decoding="async"><span>${step[1]}</span>
      </button>`
    }).join('')
    return tiles ? `<div class="photo-rail" role="group" aria-label="Day photos">${tiles}</div>` : ''
  }

  function preview(step, dayIndex, stopIndex) {
    const images = pictures(step)
    if (!images.length) return ''
    const label = step[1].replaceAll('"', '&quot;')
    return `<div class="photo-preview"><button aria-label="View photos of ${label}" onclick="gallery.open(${dayIndex},${stopIndex})">
      <img loading="lazy" decoding="async" src="${images[0]}" alt="">
      ${images.length > 1 ? '<span>1 / '+images.length+'</span>' : ''}
    </button></div>`
  }

  function update(i) {
    index = i
    dialog.querySelector('.photo-top span').textContent = `Day ${day+1} · ${i+1} / ${slides.length}`
    dialog.querySelector('strong').textContent = slides[i].name
    prev.disabled = i === 0
    next.disabled = i === slides.length-1
  }
  function show(i) {
    if (i < 0 || i >= slides.length) return
    track.scrollLeft = track.clientWidth * i
    update(i)
  }
  function open(d, k) {
    stop()
    slides = days[d].steps.flatMap((step, n) =>
      pictures(step).map(src => ({src, name:step[1], stop:n})))
    track.replaceChildren(...slides.map(({src, name}) => {
      const img = new Image()
      img.alt = name
      img.src = src
      return img
    }))
    dialog.showModal()
    show(slides.findIndex(s => s.stop === k))
  }
  track.onscroll = () => {
    if (!dialog.open || !track.clientWidth) return
    const i = Math.round(track.scrollLeft / track.clientWidth)
    if (slides[i] && i !== index) update(i)
  }
  new ResizeObserver(() => { if (dialog.open) show(index) }).observe(track)
  close.onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  dialog.onclose = () => track.replaceChildren()
  prev.onclick = () => show(index-1)
  next.onclick = () => show(index+1)
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      show(index + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  return {cover, rail, preview, open}
})()

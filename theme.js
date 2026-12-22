// Roda antes da primeira pintura para a tela não piscar no tema errado.
;(() => {
  let saved = null
  try {
    saved = localStorage.getItem('theme')
  } catch {}
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
})()

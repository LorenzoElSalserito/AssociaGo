import logoUrl from './assets/brand-mark.png'

// B-40: language chosen by the main process (same as the status text).
const lang = new URLSearchParams(window.location.search).get('lang')
if (lang && /^[a-z]{2}$/.test(lang)) document.documentElement.lang = lang

const logo = document.getElementById('logo')

if (logo) {
  logo.src = logoUrl
}

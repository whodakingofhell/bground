// Plain module (not "use client") so the server layout can inline it.
/** Inline in <head>: theme before paint, and skip the first-visit loader after it has played once this session. */
export const bootScript = `try{var t=localStorage.getItem('bground_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.setAttribute('data-theme','dark');if(sessionStorage.getItem('bg-seen'))document.documentElement.classList.add('bg-seen');sessionStorage.setItem('bg-seen','1')}catch(e){}`;

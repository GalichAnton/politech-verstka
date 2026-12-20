// В сборке игра находится в переносимой папке, в dev-режиме доступна через React Router.
export const matryoshkaUrl = import.meta.env.PROD ? './matryoshka/index.htm' : '#/matryoshka';

const { createApp } = require('./app');
const { init } = require('./db');

init().then(() => {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => console.log(`http://localhost:${port}`));
}).catch((e) => { console.error(e); process.exit(1); });

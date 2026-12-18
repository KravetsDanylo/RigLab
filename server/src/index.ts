import { app } from './app.js';
import { env } from './config/env.js';

app.listen(env.PORT, () => {
  console.log(`RigLab API запущено на http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

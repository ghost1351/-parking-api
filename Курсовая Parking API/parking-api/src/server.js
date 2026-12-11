import { env } from './config/env.js';
import app from './app.js';

app.listen(env.port, () => {
  console.log(`Parking API is running on http://localhost:${env.port}`);
});

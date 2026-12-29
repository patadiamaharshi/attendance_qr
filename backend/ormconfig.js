require('dotenv').config();
const path = require('path');

const dbType = (process.env.DB_TYPE || 'mysql').toLowerCase();

if (dbType === 'sqljs') {
  module.exports = {
    type: 'sqljs',
    location: path.resolve(__dirname, process.env.DB_SQLITE_PATH || 'data/smart_attend.sqlite'),
    autoSave: true,
    entities: ['src/**/*.entity{.ts,.js}'],
    synchronize: true,
    logging: process.env.DB_LOGGING === 'true',
  };
} else {
  module.exports = {
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'smart_attend',
    entities: ['src/**/*.entity{.ts,.js}'],
    migrations: ['src/database/migrations/*{.ts,.js}'],
    synchronize: false,
    logging: process.env.DB_LOGGING === 'true',
    timezone: 'Z',
    cli: {
      migrationsDir: 'src/database/migrations',
    },
  };
}

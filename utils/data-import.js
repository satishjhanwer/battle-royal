import path from 'path';
import csv from 'csvtojson';
import Battle from '../models/battle';
import { mongoose } from '../db/mongoose';

const importBattles = async () => {
  if (await Battle.countDocuments({})) {
    throw new Error('The battle collection already has data, nothing was imported');
  }
  const rows = await csv().fromFile(path.resolve('./file/battles.csv'));
  const battles = await Battle.insertMany(rows);
  console.log(`Imported ${battles.length} battles`);
};

importBattles()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

import * as bcrypt from 'bcrypt';

export async function hashValue(value: string) {
  const saltRounds = 10;
  return bcrypt.hash(value, saltRounds);
}

export async function compareHash(value: string, hash: string) {
  return bcrypt.compare(value, hash);
}

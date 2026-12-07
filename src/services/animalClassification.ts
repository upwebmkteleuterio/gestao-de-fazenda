import { Animal, TipoAnimal } from '@/types/database';

const MONTHS_IN_YEAR = 12;
type AnimalContext = ReadonlyArray<Partial<Pick<Animal, 'id' | 'mae_id'>>>;

export const calculateAnimalAgeMonths = (birthDate?: string): number => {
  if (!birthDate) return 0;
  const [year, month, day] = birthDate.split('-').map(Number);
  if (![year, month, day].every(Number.isFinite)) return 0;

  const today = new Date();
  let months = (today.getFullYear() - year) * MONTHS_IN_YEAR + (today.getMonth() + 1 - month);
  if (today.getDate() < day) months -= 1;
  return Math.max(0, months);
};

export const normalizeAnimalType = (animal: Partial<Animal>): TipoAnimal => {
  const tipo = animal.tipo_animal;
  const validos: TipoAnimal[] = ['vaca', 'touro', 'bezerra', 'bezerro', 'novilha', 'garrote'];
  return tipo && validos.includes(tipo) ? tipo : classifyAnimalType(animal);
};

export const classifyAnimalType = (
  animal: Partial<Animal>,
  context: AnimalContext | boolean = Boolean(animal.filhos_ids?.length),
): TipoAnimal => {
  void context;
  const ageMonths = calculateAnimalAgeMonths(animal.data_nascimento);

  if (animal.sexo === 'F') {
    if (ageMonths <= 8) return 'bezerra';
    if (ageMonths <= 30) return 'novilha';
    return 'vaca';
  }

  if (ageMonths <= 8) return 'bezerro';
  if (ageMonths <= 24) return 'garrote';
  return 'touro';
};

export const classifyAnimals = (animals: readonly Animal[]): Animal[] => (
  animals.map((animal) => ({
    ...animal,
    tipo_animal: classifyAnimalType(animal, animals),
  }))
);

export const animalTypeLabels: Record<TipoAnimal, string> = {
  vaca: 'Vaca',
  touro: 'Touro',
  bezerra: 'Bezerra',
  bezerro: 'Bezerro',
  novilha: 'Novilha',
  garrote: 'Garrote',
};

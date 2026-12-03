import Benchmark from 'benchmark';
import SuperJSON from './dist/index.js';

const stamps = () => ({ createdAt: new Date(), updatedAt: new Date() });
const nested = () =>
  Array.from({ length: 10 }, () => ({ ...stamps(), innerNested: stamps() }));
const user = (id, created, friendIds) => [
  id,
  { id, created: new Date(created), friendIds: new Set(friendIds) },
];

const instances = {
  'toy example': { a: /regexp/g, b: [new Set([1, 2, 3])] },
  'user graph': {
    users: new Map([
      user('abcde', 2020, ['a', 'b', 'c']),
      user('dasdfa', 2019, ['b', 'c']),
      user('hu-ha-hu', 2018, ['b', 'c', 'd', 'f']),
      user('umphrey', 2017, []),
    ]),
  },
  'deep nested': Array.from({ length: 100 }, () => ({
    ...stamps(),
    nested1: nested(),
    nested2: nested(),
  })),
};

const suite = new Benchmark.Suite('serialize & deserialize');

for (const [name, instance] of Object.entries(instances)) {
  suite.add(name, () => {
    SuperJSON.deserialize(SuperJSON.serialize(instance));
  });
}

suite.on('cycle', event => console.log(String(event.target))).run();

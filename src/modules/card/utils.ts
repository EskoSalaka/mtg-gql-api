import * as _ from 'lodash';

type KeyedObject = Record<PropertyKey, unknown>;

export function replaceKeysDeep(obj: unknown, keysMap: Record<string, string>): unknown {
  if (
    _.isObject(obj) &&
    Reflect.ownKeys(obj).length &&
    typeof Reflect.ownKeys(obj)[0] === 'symbol'
  ) {
    const object = obj as KeyedObject;
    let val = object[Reflect.ownKeys(object)[0]];

    object[Reflect.ownKeys(object)[0]] = _.isArray(val)
      ? val.map((item) => replaceKeysDeep(item, keysMap))
      : _.isObject(val)
        ? replaceKeysDeep(val, keysMap)
        : val;

    return object;
  } else {
    const object = obj as KeyedObject;

    return _.transform(object, function (result: KeyedObject, value, key) {
      let symbpolKeys = Reflect.ownKeys(object).filter((key) => typeof key === 'symbol');

      for (let symbolKey of symbpolKeys) {
        let val = object[symbolKey];
        result[symbolKey] = _.isArray(val)
          ? val.map((item) => replaceKeysDeep(item, keysMap))
          : _.isObject(val)
            ? replaceKeysDeep(val, keysMap)
            : val;
      }

      let currentKey = keysMap[key] || key;
      result[currentKey] = _.isObject(value) ? replaceKeysDeep(value, keysMap) : value;
    });
  }
}

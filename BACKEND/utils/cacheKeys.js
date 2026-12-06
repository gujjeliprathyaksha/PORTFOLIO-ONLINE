function publicListKey(resourceName, query) {
  const sortedQuery = Object.fromEntries(
    Object.keys(query).sort().map((key) => [key, query[key]]),
  );
  return `public:list:${resourceName}:${JSON.stringify(sortedQuery)}`;
}

module.exports = { publicListKey };

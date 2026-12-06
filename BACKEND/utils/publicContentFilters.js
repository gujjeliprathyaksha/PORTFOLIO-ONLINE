function discoverableProfileFilter() {
  return {
    singletonKey: 'profile',
    $or: [
      { isDiscoverable: true },
      { isDiscoverable: { $exists: false } },
    ],
  };
}

function publishedProjectFilter() {
  return {
    isVisible: true,
    $and: [
      {
        $or: [
          { publicationStatus: 'published' },
          { publicationStatus: { $exists: false } },
        ],
      },
    ],
  };
}

module.exports = { discoverableProfileFilter, publishedProjectFilter };

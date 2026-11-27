// لا يضيف سلوكًا افتراضيًا وهميًا. يربط عرض اللاعب وحقول الدولة والحزب بالرد الحقيقي فقط.
export function getEntityId(value) {
  if (typeof value === 'string') return /^[a-f\d]{24}$/i.test(value) ? value : null;
  if (value && typeof value === 'object') {
    const id = value._id ?? value.id;
    return typeof id === 'string' && /^[a-f\d]{24}$/i.test(id) ? id : null;
  }
  return null;
}

export function buildEntityLinks(user) {
  const countryId = getEntityId(user?.country ?? user?.countryId);
  const partyId = getEntityId(user?.party ?? user?.partyId ?? user?.mu);
  return {
    countryId,
    partyId,
    countryUrl: countryId ? `https://app.warera.io/country/${countryId}` : null,
    partyUrl: partyId ? `https://app.warera.io/party/${partyId}` : null,
  };
}

export function appendEntityLinks(container, links) {
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'entity-links';
  if (links.countryUrl) {
    const country = document.createElement('a');
    country.href = links.countryUrl;
    country.target = '_blank';
    country.rel = 'noopener';
    country.textContent = 'الدولة';
    row.append(country);
  }
  if (links.partyUrl) {
    const party = document.createElement('a');
    party.href = links.partyUrl;
    party.target = '_blank';
    party.rel = 'noopener';
    party.textContent = 'الحزب';
    row.append(party);
  }
  if (row.children.length) container.append(row);
}

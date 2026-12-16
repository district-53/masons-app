async function fetchFromApi(origin, endpoint, options = {}) {
  const url = `${origin}/${endpoint}`;

  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching from API:', error);
    throw error;
  }
}

export default fetchFromApi;
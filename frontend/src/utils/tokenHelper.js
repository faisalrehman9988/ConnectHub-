// sessionStorage is used instead of localStorage so each browser tab
// has its own isolated token. This prevents multiple logged-in accounts
// from overwriting each other's sessions.

export const setToken = (token) => {
    sessionStorage.setItem('connecthub_token', token);
};

export const getToken = () => {
    return sessionStorage.getItem('connecthub_token');
};

export const removeToken = () => {
    sessionStorage.removeItem('connecthub_token');
};

export const isAuthenticated = () => {
    return !!getToken();
};
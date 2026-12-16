export default {
  test: {
    environment: 'happy-dom',
    include: ['lab/v2/requests/*.test.jsx'],
    setupFiles: ['./tests/setup.ts'],
  },
};

const express = require('express');

const app = express();
const PORT = 3000;

app.get('/', (req, res) => {
    res.send('UAS Cloud Computing - Bucket Storage');
});

app.listen(PORT, () => {
    console.log('Server berjalan di http://localhost:3000');
});
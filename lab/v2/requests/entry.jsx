import React from 'react';
import { createRoot } from 'react-dom/client';
import { Preview } from './Preview.jsx';
import '../tokens.css';
import './preview.css';
import '../favicon.js';
createRoot(document.getElementById('root')).render(<Preview />);

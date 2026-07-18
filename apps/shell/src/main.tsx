// Module Federation needs an async boundary before any shared module
// (react, react-dom) is touched, so the real entry work happens in
// ./bootstrap and this file only dynamically imports it.
import('./bootstrap');

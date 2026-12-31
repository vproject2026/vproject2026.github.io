import { renderToString } from 'react-dom/server'
import App from './App'
export { config, isPlaceholder, githubUrl } from './config'
export const render = () => renderToString(<App />)

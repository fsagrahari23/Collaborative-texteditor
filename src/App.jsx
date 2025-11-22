import React from 'react'
import Editor from './Editor'


export default function App(){
return (
<div className="app">
<header className="header">
<h1>Yjs Collaborative Editor — WebRTC + IndexedDB</h1>
<p>Real-time collaboration with cursor awareness and persistence.</p>
</header>
<main>
<Editor roomName="demo-room"/>
</main>
</div>
)
}
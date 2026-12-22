import { useApp } from '../../context/AppContext'

export function Footer(){
  const {setInfoModal,route}=useApp()
  return <footer className={'endlinks '+(route==='landing'?'endhome':'')}>
    {['about','help','privacy','contact'].map(id=><button key={id} onClick={()=>setInfoModal(id)}>{id}</button>)}
  </footer>
}

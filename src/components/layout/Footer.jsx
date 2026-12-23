import { useLanguage } from '../../i18n/useLanguage'
import { useApp } from '../../context/AppContext'

export function Footer(){
  const { tr } = useLanguage()
  const {setInfoModal,route}=useApp()
  return <footer className={'endlinks '+(route==='landing'?'endhome':'')}>
    {['about','help','privacy','feedback','contact'].map(id=><button key={id} onClick={()=>setInfoModal(id)}>{tr(id)}</button>)}
  </footer>
}

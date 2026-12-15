import './style.css';import type {Metadata} from 'next';
export const metadata:Metadata={title:'Coffee Dude',description:'Your daily coffee, made easy.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}

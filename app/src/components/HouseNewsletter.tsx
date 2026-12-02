import {useEditorialContent} from '@/lib/editorialContent';
import {editorialDefaults} from '@/data/editorialDefaults';
import NewsletterSignup from './NewsletterSignup';
import Reveal from './Reveal';
import '../pages/RoundTwo.css';
export default function HouseNewsletter(){const {content,disabled}=useEditorialContent('newsletter-home',editorialDefaults['newsletter-home']);if(disabled)return null;const image=content.images[0];return <section id="newsletter" className="house-newsletter" aria-labelledby="house-newsletter-title"><div className="roundtwo-shell house-newsletter-layout"><Reveal className="house-newsletter-visual">{image&&<figure><img src={image.src} alt={image.alt} width="1000" height="1000" loading="lazy"/><figcaption>{image.caption}</figcaption></figure>}<span aria-hidden="true">From the House,<br/>with consideration.</span></Reveal><Reveal className="house-newsletter-copy"><p className="editorial-kicker">{content.subtitle}</p><h2 id="house-newsletter-title">{content.title}</h2><p>{content.intro}</p><NewsletterSignup/></Reveal></div></section>;}

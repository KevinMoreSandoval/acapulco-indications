import styles from './footer.module.css'
import Image from 'next/image'
import developerLogo from '../../../../public/assets/img/logo-dark.png'
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaLocationDot,
  FaPhone,
  FaRegEnvelope,
  FaTiktok,
  FaWhatsapp,
  FaYoutube,
} from 'react-icons/fa6'
import LinkItem from '../link-item'

const quickLinks = [
  { label: 'Transparencia', href: '' },
  { label: 'Políticas de privacidad', href: '' },
  { label: 'Contacto', href: '' },
  { label: 'Política de Calidad', href: '' },
  { label: 'Política de Seguridad y Salud en el Trabajo', href: '' },
  { label: 'Derechos y Deberes del paciente', href: '' },
]

const socialNetworks = [
  { name: 'Facebook', href: '', icon: FaFacebook },
  { name: 'YouTube', href: '', icon: FaYoutube },
  { name: 'LinkedIn', href: '', icon: FaLinkedin },
  { name: 'Instagram', href: '', icon: FaInstagram },
  { name: 'TikTok', href: '', icon: FaTiktok },
]

const Footer = () => {
  return (
    <div className={styles.footer}>
      <div className={styles.container}>
        <Image className={styles.logo} src="/assets/img/logo-gobrecallao-v2.png" alt="Centro de Salud Acapulco" width={150} height={70} loading="lazy" />
        <section className={styles.section} aria-label="Enlaces rápidos">
          <h3>Enlaces rápidos</h3>
          <ul className={styles.items}>
            {quickLinks.map(({ label, href }) => (
              <li key={label}><LinkItem label={label} href={href} /></li>
            ))}
          </ul>
        </section>
        <section className={styles.section} aria-label="Contacto">
          <h3>Contacto</h3>
          <ul className={styles.items}>
            <li><LinkItem label="xxxxxx@gmail.com" href="" icon={<FaRegEnvelope />} /></li>
            <li><LinkItem label="xxxxxx666" href="" icon={<FaPhone />} /></li>
            <li><LinkItem label="xxx xxx 123" href="" icon={<FaWhatsapp />} /></li>
            <li><LinkItem label="Av. xxxxxx" href="" icon={<FaLocationDot />} /></li>
          </ul>
        </section>
        <section className={styles.section} aria-label="Redes sociales">
          <h3>Redes sociales</h3>
          <ul className={styles.socialItems}>
            {socialNetworks.map(({ name, href, icon: Icon }) => (
              <li key={name}><LinkItem label={name} href={href} icon={<Icon />} iconOnly /></li>
            ))}
          </ul>
        </section>
      </div>
      <div className={styles.copyright}>
        <p>© {new Date().getFullYear()} Centro de Salud Acapulco. Todos los derechos reservados.</p>
      </div>
      <section className={styles.developer} aria-label="Desarrollado por">
        <span>Desarrollado por</span>
        <Image className={styles.developerLogo} src={developerLogo} alt="Logo del desarrollador" width={200} loading="lazy" />
      </section>
    </div>
  )
}

export default Footer

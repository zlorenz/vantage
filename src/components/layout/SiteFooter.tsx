/**
 * SiteFooter — structural chrome bar (Figma 149:21611).
 *
 * Server component. Soft-black bar: email left, orange mark center,
 * social icon cells right. Hidden on homepage / work index via globals.css.
 * Social links render only when populated in siteSettings.
 */

import type {CSSProperties} from 'react';
import type {Locale} from '@/i18n/routing';
import type {SiteSettings} from '@/types/sanity';
import './site-footer.css';

interface SiteFooterProps {
  locale: Locale;
  siteSettings: SiteSettings;
}

export type SiteSocialKey =
  | 'socialVimeo'
  | 'socialInstagram'
  | 'socialFacebook'
  | 'socialXinpianchang'
  | 'socialXiaohongshu';

type SocialDef = {
  key: SiteSocialKey;
  label: string;
  icon: 'fa-vimeo' | 'fa-instagram' | 'fa-facebook' | 'xinpianchang' | 'xiaohongshu';
  /** Figma-exported glyph for the site footer chrome cells. */
  footerSrc: string;
};

/** English social order — footer + nav. Single source of the icon definitions. */
export const FOOTER_SOCIAL_ORDER: readonly SocialDef[] = [
  {
    key: 'socialVimeo',
    label: 'Vimeo',
    icon: 'fa-vimeo',
    footerSrc: '/brand/footer/vimeo.svg',
  },
  {
    key: 'socialInstagram',
    label: 'Instagram',
    icon: 'fa-instagram',
    footerSrc: '/brand/footer/instagram.svg',
  },
  {
    key: 'socialFacebook',
    label: 'Facebook',
    icon: 'fa-facebook',
    footerSrc: '/brand/footer/facebook.svg',
  },
  // YouTube / LinkedIn stay in siteSettings + Studio; not shown on the front end.
  {
    key: 'socialXinpianchang',
    label: 'Xinpianchang',
    icon: 'xinpianchang',
    footerSrc: '/brand/footer/xinpianchang.svg',
  },
  {
    key: 'socialXiaohongshu',
    label: 'Xiaohongshu',
    icon: 'xiaohongshu',
    footerSrc: '/brand/footer/xiaohongshu.svg',
  },
] as const;

/**
 * Locale-specific social order for the footer and both nav menus.
 * English keeps FOOTER_SOCIAL_ORDER. Chinese moves Xinpianchang then
 * Xiaohongshu to the front, derived from the same definitions.
 */
export function getSocialOrder(locale: Locale): readonly SocialDef[] {
  if (locale !== 'zh') {
    return FOOTER_SOCIAL_ORDER;
  }

  const xinpianchang = FOOTER_SOCIAL_ORDER.find(
    (s) => s.key === 'socialXinpianchang',
  );
  const xiaohongshu = FOOTER_SOCIAL_ORDER.find(
    (s) => s.key === 'socialXiaohongshu',
  );
  const rest = FOOTER_SOCIAL_ORDER.filter(
    (s) => s.key !== 'socialXinpianchang' && s.key !== 'socialXiaohongshu',
  );

  if (!xinpianchang || !xiaohongshu) {
    return FOOTER_SOCIAL_ORDER;
  }

  return [xinpianchang, xiaohongshu, ...rest];
}

function XinpianchangIcon({className = 'h-7 w-7 fill-current'}: {className?: string}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 615.8"
      role="img"
      focusable="false"
      className={className}
      aria-hidden
    >
      <g transform="translate(0.000000,700.000000) scale(0.100000,-0.100000)">
        <path d="M1524.8,6986.5c-334-46-612-184-836-418c-381-397-593-1019-675-1977c-21-243-17-1162,5-1400 c54-573,152-1004,307-1355c110-248,219-413,380-575c244-246,522-372,900-411c669-68,1665,288,2761,987l145,93l180-49 c481-131,707-190,711-186c3,2-41,176-98,386l-102,382l136,136c252,255,382,430,502,677c282,580,191,1142-279,1729 c-102,128-346,372-496,497c-550,460-1408,965-2095,1234c-356,140-664,220-970,255C1879.8,7004.5,1642.8,7002.5,1524.8,6986.5z  M1467.8,4790.5c151-32,249-127,307-297l26-77l3-617l3-618h-170h-170l-3,573l-3,572l-25,50c-32,65-77,95-142,95c-27,0-64-7-83-15 c-49-20-131-100-198-193l-57-79v-502v-501h-170h-170v795v795h144h143l7-37c3-21,6-73,6-116v-77l93,93 C1152.8,4780.5,1291.8,4827.5,1467.8,4790.5z M2962.8,4785.5c117-24,196-67,284-154c89-88,136-175,170-315c18-75,22-118,21-257 c0-92-3-171-7-177c-4-8-153-11-472-11h-466l6-63c16-172,115-300,266-343c108-32,374-8,579,52l22,6v-150v-151l-52-16 c-159-48-454-76-592-56c-373,53-576,332-576,791c0,293,80,522,239,681C2536.8,4774.5,2739.8,4831.5,2962.8,4785.5z M3919.8,4763.5 c2-4,30-230,61-502c30-272,59-524,63-560l8-65l22,85c13,47,58,202,100,345l77,260h130h130l56-170c31-93,80-250,110-347 c29-98,54-177,55-175c3,3,36,332,74,727c16,173,32,336,36,363l6,47h154c85,0,154-2,154-4s-45-358-100-792s-100-790-100-791 c0-2-87-3-192-3h-193l-55,183c-30,100-72,246-95,324c-22,78-43,144-46,148c-3,3-11-20-18-51c-7-30-48-177-92-325 c-43-148-79-272-79-274c0-3-88-5-195-5c-149,0-195,3-195,13c0,6-45,361-99,787c-55,426-97,778-95,782 C3608.8,4774.5,3912.8,4773.5,3919.8,4763.5z" />
        <path d="M2690.8,4487.5c-95-44-162-148-183-281l-9-55h299h300l-7,63c-15,131-72,229-157,271 C2862.8,4520.5,2762.8,4521.5,2690.8,4487.5z" />
      </g>
    </svg>
  );
}

function XiaohongshuIcon({className = 'h-7 w-7 fill-current'}: {className?: string}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      role="img"
      focusable="false"
      className={className}
      aria-hidden
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5 0h14a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5ZM20.53 10.26c0 0.01 0.01 0.02 0.06 0.01h0.59a0.65 0.65 0 0 0 0.64-0.79 0.65 0.65 0 0 0-0.72-0.51 0.65 0.65 0 0 0-0.57 0.65c0 0.08 0 0.55 0 0.64z m-9.45 3.94c-0.16 0.01-1.11 0.01-1.38 0.01a2.07 2.07 0 0 1-0.63-0.11 0.02 0.02 0 0 0-0.02 0.02l-0.59 1.27a0.02 0.02 0 0 0 0.01 0.02c0.09 0.05 0.28 0.1 0.41 0.1 0.54 0.01 1.08 0.01 1.62 0 0.01 0 0.02 0 0.02-0.01l0.59-1.27a0.02 0.02 0 0 0-0.02-0.03z m-8.55-3.92c-0.05 0-0.06 0.01-0.06 0.01a0.68 0.68 0 0 0-0.01 0.07c-0.02 0.32-0.03 0.4-0.19 2.51-0.01 0.2-0.03 0.32-0.11 0.5-0.02 0.04-0.03 0.03 0 0.09 0.04 0.08 0.56 1.25 0.65 1.43 0 0.01 0.01 0.01 0.01 0.01 0.01 0 0.03-0.02 0.04-0.03 0.12-0.16 0.22-0.32 0.31-0.5 0.25-0.52 0.36-1.09 0.39-1.4 0.02-0.09 0.02-0.18 0.03-0.27l0.17-2.15 0.01-0.24c0.01-0.02 0-0.02-0.02-0.03z m5.92 3.09a1.17 1.17 0 0 1-0.12-0.5c0-0.07-0.02-0.32-0.19-2.51a0.36 0.36 0 0 0-0.01-0.07c0-0.01-0.04-0.01-0.06-0.01h-1.21c-0.03 0.01-0.03 0.01-0.03 0.03l0.02 0.24c0.06 0.81 0.12 1.61 0.19 2.42 0.04 0.33 0.15 0.89 0.4 1.4 0.08 0.18 0.18 0.34 0.3 0.5 0.02 0.01 0.03 0.04 0.04 0.04 0.02 0 0.61-1.35 0.66-1.45 0.03-0.06 0.03-0.05 0.01-0.09z m3.16-0.75h-0.71a0.1 0.1 0 0 1-0.1-0.15l0.97-2.15a0.02 0.02 0 0 0-0.02-0.03l-1.08 0a0.12 0.12 0 0 1-0.11-0.18l0.72-1.6a0.02 0.02 0 0 0-0.02-0.03h-1.28c-0.01 0-0.02 0.01-0.02 0.01l-0.76 1.7c-0.07 0.14-0.26 0.52-0.33 0.77a0.44 0.44 0 0 0-0.02 0.16 0.38 0.38 0 0 0 0.19 0.31 0.81 0.81 0 0 0 0.38 0.1h0.49c0.03 0-0.57 1.21-0.69 1.61a0.43 0.43 0 0 0-0.02 0.15 0.38 0.38 0 0 0 0.19 0.32c0.12 0.08 0.28 0.1 0.39 0.1l1.36 0c0.01 0 0.02 0 0.02-0.01l0.47-1.05a0.02 0.02 0 0 0-0.02-0.03z m-5.68-4.05h-1.24a0.03 0.03 0 0 0-0.03 0.02c0 0.86-0.01 2.3-0.01 5.61 0 0.23-0.22 0.21-0.23 0.21h-0.61c-0.03 0-0.03 0.01-0.03 0.04 0 0.03 0.38 0.88 0.46 1.04 0 0.02 0.02 0.03 0.04 0.03 0.13 0 0.63 0 0.77-0.02 0.12-0.01 0.24-0.05 0.36-0.1 0.24-0.13 0.4-0.35 0.49-0.63 0.04-0.14 0.06-0.29 0.06-0.44 0-1.91 0-3.82-0.01-5.74a0.03 0.03 0 0 0-0.03-0.02z m9.67 5.66c0-0.02-0.01-0.02-0.02-0.02h-1.2c-0.04 0-0.04 0-0.04-0.04v-3.83c0-0.06-0.01-0.05 0.05-0.05h0.71c0.07 0 0.06 0 0.06-0.06v-1.19c0-0.07 0.01-0.06-0.06-0.06h-2.88c-0.05 0-0.06-0.01-0.06 0.06v1.18c0 0.07 0 0.07 0.07 0.07h0.7c0.06 0 0.06-0.01 0.06 0.05v3.8c0 0.08 0 0.07-0.07 0.07-0.31 0-0.91 0-1.07 0-0.04 0-0.05 0.02-0.05 0.02l-0.57 1.25s-0.02 0.02-0.01 0.03c0 0.01 0.01 0 0.05 0 1.43 0.01 2.86 0.01 4.3 0.01 0.02 0 0.03-0.01 0.03-0.03v-1.26z m3.43-2.82c0 0.01-0.01 0.02-0.02 0.02-0.28 0.01-0.57 0-0.85 0-0.01 0-0.02 0-0.02-0.02 0-0.35 0-0.71-0.01-1.07 0-0.05 0-0.05 0.06-0.05l0.6 0c0.04 0 0.07 0 0.1 0.01 0.08 0.02 0.13 0.09 0.14 0.16 0 0.36 0 0.95 0 0.95z m2.19 0.2a1.6 1.6 0 0 0-0.73-0.18h-0.14c-0.04 0-0.04 0-0.04-0.03v-0.87c0-0.11 0-0.22-0.02-0.32a1.5 1.5 0 0 0-0.13-0.44 1.26 1.26 0 0 0-0.55-0.58 1.78 1.78 0 0 0-0.82-0.21c-0.13 0-0.47 0-0.59 0-0.06 0-0.06 0-0.06-0.06v-0.4c0-0.03-0.01-0.03-0.04-0.03h-1.24s-0.02 0-0.02 0c-0.01 0.01-0.01 0.01-0.01 0.02v0.45c0 0.03-0.04 0.01-0.06 0.02h-0.78c-0.02 0-0.03 0-0.03 0.02v1.22c0 0.07 0 0.07 0.07 0.07h0.75c0.06 0 0.06 0.1 0.06 0.1v0.94s0 0.1-0.05 0.1h-1.22c-0.05 0-0.05 0.07-0.05 0.07v1.18s-0.01 0.06 0.05 0.06h1.2c0.07 0 0.06-0.01 0.06 0.06v2.65c0 0.07 0 0.07 0.07 0.07h1.17c0.08 0 0.07 0 0.07-0.07v-2.68c0-0.03 0.01-0.03 0.03-0.03l1.9 0c0.08 0 0.16 0.01 0.23 0.05a0.38 0.38 0 0 1 0.23 0.33c0.01 0.33 0 0.65 0 0.97 0 0.22-0.09 0.31-0.27 0.31h-1c-0.02 0-0.02 0-0.02 0.02 0.15 0.36 0.31 0.72 0.47 1.07a0.04 0.04 0 0 0 0.03 0.02c0.14 0.01 0.28 0 0.42 0.01 0.12-0.01 0.42 0 0.54-0.01a1.67 1.67 0 0 0 0.34-0.06c0.48-0.15 0.8-0.58 0.8-1.08v-1.63c0-0.1-0.01-0.21-0.03-0.31 0 0.06-0.02-0.53-0.59-0.82z"
      />
    </svg>
  );
}

function FaIcon({
  name,
  className = 'h-7 w-7 fill-current',
}: {
  name: string;
  className?: string;
}) {
  const paths: Record<string, string> = {
    'fa-vimeo':
      'M23.9765 6.4168c-.105 2.338-1.739 5.5429-4.894 9.6088-3.2679 4.247-6.0258 6.3699-8.2898 6.3699-1.409 0-2.578-1.294-3.553-3.881l-1.9179-7.1138c-.719-2.584-1.488-3.878-2.312-3.878-.179 0-.806.378-1.8809 1.132l-1.129-1.457a315.06 315.06 0 003.501-3.1279c1.579-1.368 2.765-2.085 3.5539-2.159 1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.5069.5389 2.45 1.1309 3.674 1.7759 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.8679 3.434-5.7568 6.7619-5.6368 2.4729.06 3.6279 1.664 3.4929 4.7969z',
    'fa-instagram':
      'M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.9.2 2.3.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.3.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.2 1.9-.4 2.3-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.3.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.9-.2-2.3-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.4-2.3-.1-1.3-.1-1.7-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.9.4-2.3.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.3-.4 1.3-.1 1.7-.1 4.9-.1M12 0C8.7 0 8.3 0 7 0 5.7.1 4.8.1 4 .3 3.2.6 2.5 1 1.8 1.8.9 2.5.5 3.2.3 4 .1 4.8 0 5.7 0 7 0 8.3 0 8.7 0 12s0 3.7.1 5c.1 1.3.2 2.1.4 2.9.2.8.6 1.5 1.3 2.2.7.7 1.4 1.1 2.2 1.3.8.2 1.6.3 2.9.4 1.3.1 1.7.1 5 .1s3.7 0 5-.1c1.3-.1 2.1-.2 2.9-.4.8-.2 1.5-.6 2.2-1.3.7-.7 1.1-1.4 1.3-2.2.2-.8.3-1.6.4-2.9.1-1.3.1-1.7.1-5s0-3.7-.1-5c-.1-1.3-.2-2.1-.4-2.9-.2-.8-.6-1.5-1.3-2.2-.7-.7-1.4-1.1-2.2-1.3-.8-.2-1.6-.3-2.9-.4C15.7 0 15.3 0 12 0z M12 5.8a6.2 6.2 0 100 12.4 6.2 6.2 0 000-12.4zm0 10.2a4 4 0 110-8 4 4 0 010 8zm6.4-11.5a1.4 1.4 0 11-2.9 0 1.4 1.4 0 012.9 0z',
    'fa-facebook':
      'M24 12.1c0-6.6-5.4-12-12-12S0 5.5 0 12.1c0 6 4.4 11 10.1 11.9v-8.4H7.1v-3.5h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.8v2.2h3.4l-.5 3.5h-2.9v8.4C19.6 23.1 24 18.1 24 12.1z',
  };
  const d = paths[name];
  if (!d) return null;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function SocialGlyph({
  icon,
  className = 'h-7 w-7 fill-current',
}: {
  icon: SocialDef['icon'];
  className?: string;
}) {
  if (icon === 'xinpianchang') return <XinpianchangIcon className={className} />;
  if (icon === 'xiaohongshu') return <XiaohongshuIcon className={className} />;
  return <FaIcon name={icon} className={className} />;
}

export function resolveSiteSocials(
  siteSettings: SiteSettings,
  order: readonly SocialDef[] = FOOTER_SOCIAL_ORDER,
): Array<SocialDef & {url: string}> {
  return order
    .map((s) => {
      const url = siteSettings[s.key]?.trim();
      return url ? {...s, url} : null;
    })
    .filter((s): s is SocialDef & {url: string} => Boolean(s));
}

const DEFAULT_SOCIAL_LINK_CLASS =
  'inline-flex text-white transition-colors duration-vp-default hover:text-vp-link';

export function FooterSocials({
  siteSettings,
  linkClassName = DEFAULT_SOCIAL_LINK_CLASS,
  order = FOOTER_SOCIAL_ORDER,
}: {
  siteSettings: SiteSettings;
  linkClassName?: string;
  order?: readonly SocialDef[];
}) {
  const socials = resolveSiteSocials(siteSettings, order);
  if (!socials.length) return null;

  return (
    <ul className="vp-footer-social m-0 flex list-none gap-5 p-0">
      {socials.map((s) => (
        <li key={s.key}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            title={s.label}
            aria-label={s.label}
            className={linkClassName}
          >
            <SocialGlyph icon={s.icon} />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function SiteFooter({locale, siteSettings}: SiteFooterProps) {
  const email = siteSettings.contactEmail?.trim();
  const socials = resolveSiteSocials(siteSettings, getSocialOrder(locale));

  return (
    <footer className="vp-site-footer">
      <div className="vp-site-footer__email">
        {email ? (
          <a href={`mailto:${email}`} className="vp-site-footer__email-link">
            <img
              src="/brand/footer/mail.svg"
              alt=""
              width={32}
              height={32}
              className="vp-site-footer__mail-icon"
              aria-hidden
            />
            <span>{email}</span>
          </a>
        ) : null}
      </div>

      <div className="vp-site-footer__mark" aria-hidden="true">
        <img
          src="/brand/footer/mark.svg"
          alt=""
          width={40}
          height={40}
          className="vp-site-footer__mark-img"
        />
      </div>

      {socials.length ? (
        <ul className="vp-site-footer__socials">
          {socials.map((s) => (
            <li key={s.key} className="vp-site-footer__social">
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                title={s.label}
                aria-label={s.label}
                className="vp-site-footer__social-link"
              >
                <span
                  className="vp-site-footer__social-icon"
                  style={
                    {
                      '--vp-footer-social-icon': `url(${s.footerSrc})`,
                    } as CSSProperties
                  }
                  aria-hidden
                />
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </footer>
  );
}

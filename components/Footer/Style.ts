import styled from 'styled-components'

export const FooterWrapper = styled.footer`
  background: #081638;
  padding: 3rem 0 1.5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
`

export const Container = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.5rem;
`

export const FooterContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  text-align: center;
`

export const Logo = styled.div`
  font-size: 1.5rem;
  font-weight: 800;
  color: #fff;
  
  strong {
    color: #d7ff32;
  }
`

export const About = styled.section`
  max-width: 640px;
  margin: 0 auto 1.5rem;
  scroll-margin-top: 6rem;

  h2 {
    margin: 0 0 0.75rem;
    color: #fff;
    font-size: 1.25rem;
    font-weight: 700;
  }

  p {
    margin: 0;
    color: rgba(255, 255, 255, 0.82);
    font-size: 1rem;
    line-height: 1.7;
  }
`

export const FooterNav = styled.nav`
  display: flex;
  gap: 2rem;
  flex-wrap: wrap;
  justify-content: center;
  
  a,
  button {
    color: rgba(255, 255, 255, 0.82);
    text-decoration: none;
    font-size: 0.9rem;
    transition: color 0.2s;
    
    &:hover,
    &:focus-visible {
      color: #d7ff32;
    }
  }

  button {
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    cursor: pointer;
  }
`

export const Policies = styled.section`
  width: 100%;
  max-width: 800px;
  text-align: left;
  color: rgba(255, 255, 255, 0.82);

  details {
    border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  }

  summary {
    padding: 1rem 0;
    color: #fff;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
  }

  summary:focus-visible {
    outline: 2px solid #d7ff32;
    outline-offset: 4px;
  }

  details > div {
    padding-bottom: 1rem;
  }

  p {
    margin: 0 0 0.75rem;
    font-size: 1rem;
    line-height: 1.7;
    overflow-wrap: anywhere;
  }

  a {
    color: #d7ff32;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`

export const Divider = styled.div`
  width: 100%;
  height: 1px;
  background: rgba(255, 255, 255, 0.2);
  margin: 1.5rem 0;
`

export const Copyright = styled.p`
  color: rgba(255, 255, 255, 0.75);
  font-size: 0.85rem;
`

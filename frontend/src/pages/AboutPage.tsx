export function AboutPage() {
  return (
    <main className="page-content page-plain">
      <section className="info-card">
        <span className="eyebrow">Nasza historia</span>
        <h1>Poznaj sklep zawiązane.</h1>
        <p>
          W sklepie zawiązane znajdziesz akcesoria i pomysły na prezent.
          Sprawdź aktualną ofertę i wybierz produkt dla siebie lub bliskiej
          osoby.
        </p>
        <div className="info-grid">
          <div>
            <strong>Akcesoria</strong>
            <span>produkty do codziennego użytku</span>
          </div>
          <div>
            <strong>Wyjątkowe</strong>
            <span>pomysły na prezent</span>
          </div>
          <div>
            <strong>Oferta</strong>
            <span>sprawdź dostępne produkty</span>
          </div>
        </div>
      </section>
    </main>
  );
}

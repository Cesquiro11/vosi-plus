import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  Store,
  MapPin,
  TicketPercent,
  BarChart3,
  Eye,
  CheckCircle2,
  ArrowLeft,
  Copy,
  CreditCard,
} from "lucide-react";
import { argentinaLocations, pageHead } from "@/lib/heylo-data";

type MerchantVenue = {
  id: string;
  name: string;
  province: string;
  city: string;
  address: string;
  category: string;
  image: string;
  description: string;
  discount: string;
  promoTitle: string;
  conditions: string;
  fecha_inicio: string;
  fecha_fin: string;
  plan: "Punto de Encuentro" | "Destacado en Muro";
  views: number;
  redemptions: number;
  status: "pendiente" | "activo" | "pausado";
  paymentMode: "Primer mes gratis" | "Suscripcion";
};

export const Route = createFileRoute("/comercios")({
  head: () =>
    pageHead(
      "Comercios",
      "Sumá tu local como Punto de Encuentro y conectá tu negocio con la comunidad Vosi+.",
    ),
  component: Comercios,
});

function readVenues(): MerchantVenue[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("vosi-merchants") ?? "[]");
  } catch {
    return [];
  }
}

function Comercios() {
  const MERCADO_PAGO_ALIAS = "cesar957.mp";
  const WHATSAPP_NUMBER = "5492964528166";
  const MP_LINK_30000 = "[LINK_MP_30000]";
  const MP_LINK_45000 = "[LINK_MP_45000]";
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [category, setCategory] = useState("Cafetería");
  const [image, setImage] = useState("");
  const [discount, setDiscount] = useState("");
  const [conditions, setConditions] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [plan, setPlan] = useState<"Punto de Encuentro" | "Destacado en Muro">(
    "Punto de Encuentro",
  );
  const [paymentMode, setPaymentMode] = useState<"Primer mes gratis" | "Suscripcion">(
    "Primer mes gratis",
  );
  const [step, setStep] = useState<"form" | "request" | "success">("form");
  const [venues, setVenues] = useState<MerchantVenue[]>(readVenues);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !province ||
      !city ||
      !name.trim() ||
      !address.trim() ||
      !discount.trim() ||
      !fechaInicio ||
      !fechaFin
    )
      return;
    if (fechaFin < fechaInicio) return;
    setStep("request");
  };

  const submitRequest = () => {
    const venue: MerchantVenue = {
      id: `merchant-${Date.now()}`,
      name: name.trim(),
      province,
      city,
      address: address.trim(),
      category,
      image:
        image ||
        "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=85",
      description: conditions.trim() || "Un nuevo punto de encuentro para la comunidad Vosi+.",
      discount: discount.trim(),
      promoTitle: discount.trim(),
      conditions: conditions.trim(),
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      plan,
      views: 0,
      redemptions: 0,
      status: "pendiente",
      paymentMode,
    };
    const updated = [venue, ...venues];
    localStorage.setItem("vosi-merchants", JSON.stringify(updated));
    setVenues(updated);
    setStep("success");
    const message = `Hola Vosi+, quiero solicitar la alta del comercio ${name.trim()} en ${city}, ${province}. Plan: ${plan}. Modalidad: ${paymentMode}.`;
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <main className="merchant-page">
      <div className="merchant-hero">
        <span className="eyebrow">
          <Store size={13} /> PARA COMERCIOS Y ANUNCIANTES
        </span>
        <h1>Tu local puede ser el próximo Punto de Encuentro.</h1>
        <p>
          Activá promociones exclusivas, recibí visitas de la comunidad y convertí buenas
          conversaciones en encuentros reales.
        </p>
        <Link className="secondary-button" to="/encuentros">
          <ArrowLeft size={15} /> Ver Encuentros
        </Link>
      </div>

      <section className="merchant-plans">
        <article
          className={`merchant-plan card ${plan === "Punto de Encuentro" ? "selected" : ""}`}
        >
          <span className="plan-badge">Plan mensual</span>
          <h2>Plan Punto de Encuentro (Básico)</h2>
          <strong>
            $30.000 <small>ARS / mes</small>
          </strong>
          <div className="founder-free">¡1er mes GRATIS como Comercio Fundador!</div>
          <p>Ficha en tu ciudad, cupón exclusivo y contador de canjes.</p>
          <button className="secondary-button full" onClick={() => setPlan("Punto de Encuentro")}>
            Elegir plan
          </button>
        </article>
        <article
          className={`merchant-plan card featured ${plan === "Destacado en Muro" ? "selected" : ""}`}
        >
          <span className="plan-badge">Más elegido · Máxima visibilidad</span>
          <h2>Plan Destacado en Muro</h2>
          <strong>
            $45.000 <small>ARS / mes</small>
          </strong>
          <div className="founder-free">¡1er mes GRATIS como Comercio Fundador!</div>
          <p>Todo lo anterior + destacada visual en el Muro y mayor exposición.</p>
          <button className="primary-button full" onClick={() => setPlan("Destacado en Muro")}>
            Elegir plan
          </button>
        </article>
      </section>

      {step === "form" && (
        <form className="merchant-form card" onSubmit={submit}>
          <div className="merchant-form-heading">
            <span className="dialog-icon">
              <Store size={24} />
            </span>
            <div>
              <h2>Dar de alta tu local</h2>
              <p>Tu solicitud quedará pendiente hasta la aprobación de Vosi+.</p>
            </div>
          </div>
          <div className="merchant-fields">
            <label>
              Provincia
              <select
                value={province}
                onChange={(e) => {
                  setProvince(e.target.value);
                  setCity("");
                }}
                required
              >
                <option value="">Seleccionar provincia</option>
                {Object.keys(argentinaLocations).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Ciudad
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                disabled={!province}
              >
                <option value="">Seleccionar ciudad</option>
                {(argentinaLocations[province] ?? []).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Nombre del local
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label>
              Dirección
              <input value={address} onChange={(e) => setAddress(e.target.value)} required />
            </label>
            <label>
              Rubro
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Cafetería</option>
                <option>Bar</option>
                <option>Espacio cultural</option>
                <option>Restaurante</option>
              </select>
            </label>
            <label>
              Imagen o logo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setImage(String(reader.result));
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            <label>
              Título del cupón
              <input
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="Ej. 20% de descuento"
                required
              />
            </label>
            <label>
              Fecha de inicio
              <input
                name="fecha_inicio"
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                required
              />
            </label>
            <label>
              Fecha de finalización
              <input
                name="fecha_fin"
                type="date"
                value={fechaFin}
                min={fechaInicio || undefined}
                onChange={(e) => setFechaFin(e.target.value)}
                required
              />
            </label>
            <label className="wide">
              Condiciones
              <textarea
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                rows={4}
                placeholder="Presentá el cupón al momento de pagar..."
              />
            </label>
          </div>
          <button className="primary-button merchant-submit" type="submit">
            Continuar a confirmación
          </button>
        </form>
      )}

      {step === "request" && (
        <section className="merchant-confirm card">
          <TicketPercent size={38} />
          <h2>Confirmá tu solicitud de contratación</h2>
          <p>
            <strong>{plan}</strong> para {name} en {city}, {province}.
          </p>
          <fieldset className="payment-choice">
            <legend>Elegí cómo continuar</legend>
            <label>
              <input
                type="radio"
                checked={paymentMode === "Primer mes gratis"}
                onChange={() => setPaymentMode("Primer mes gratis")}
              />
              Activar mi 1er Mes Gratis de Prueba
            </label>
            <label>
              <input
                type="radio"
                checked={paymentMode === "Suscripcion"}
                onChange={() => setPaymentMode("Suscripcion")}
              />
              Abonar suscripción ahora
            </label>
          </fieldset>
          <div className="payment-summary">
            <span>
              {paymentMode === "Primer mes gratis"
                ? "Primer mes fundador"
                : "Plan mensual seleccionado"}
            </span>
            <strong>
              {paymentMode === "Primer mes gratis"
                ? "GRATIS"
                : plan === "Destacado en Muro"
                  ? "$45.000 ARS"
                  : "$30.000 ARS"}
            </strong>
          </div>
          {paymentMode === "Suscripcion" && (
            <div className="mercado-pago-box">
              <span>Transferencia Mercado Pago</span>
              <strong className="mp-alias">
                Alias: {MERCADO_PAGO_ALIAS}
                <button
                  type="button"
                  className="copy-alias"
                  aria-label="Copiar alias Mercado Pago"
                  onClick={() => navigator.clipboard?.writeText(MERCADO_PAGO_ALIAS)}
                >
                  <Copy size={15} /> Copiar
                </button>
              </strong>
              <small>Incluí el nombre del local y la ciudad en el concepto.</small>
              <a
                className="primary-button mp-card-button"
                href={plan === "Destacado en Muro" ? MP_LINK_45000 : MP_LINK_30000}
                target="_blank"
                rel="noopener noreferrer"
              >
                <CreditCard size={17} />
                Pagar con tarjeta de Mercado Pago
              </a>
              <small>1 pago con débito, crédito o dinero en cuenta</small>
            </div>
          )}
          <button className="whatsapp-button full" onClick={submitRequest}>
            Enviar comprobante / Solicitar alta por WhatsApp
          </button>
          <button className="text-button" onClick={() => setStep("form")}>
            Volver y editar
          </button>
        </section>
      )}

      {step === "success" && (
        <section className="merchant-success card">
          <CheckCircle2 size={42} />
          <h2>¡Solicitud enviada!</h2>
          <p>
            El local quedó en estado pendiente y será visible en Encuentros recién después de la
            aprobación de Vosi+.
          </p>
          <div className="merchant-stats">
            <div>
              <Eye size={20} />
              <strong>{venues[0]?.views ?? 0}</strong>
              <span>Vistas</span>
            </div>
            <div>
              <BarChart3 size={20} />
              <strong>{venues[0]?.redemptions ?? 0}</strong>
              <span>Canjes</span>
            </div>
          </div>
          <Link className="primary-button" to="/encuentros">
            Ver publicado en Encuentros
          </Link>
        </section>
      )}
    </main>
  );
}

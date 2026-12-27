import {Assignment} from "./FacadeEditor";
import { Music2 as MusicNote } from "lucide-react";
import { useRef } from "react";
import {
  storeStatus,
  weekdays,
  type Business,
  type Hours,
  type Music,
  type Delivery,
} from "@/lib/site/model";
import { Add, Text, NumberBox, Check, Dates, Pick, replace, type Form } from "./Fields";
import s from "./Site.module.css";
function Day({ value, set }: { value: Hours; set: (v: Hours) => void }) {
  return (
    <>
      <Check
        label="Día cerrado"
        v={value.opens === null}
        set={(b) => set({ opens: b ? null : "", closes: b ? null : "" })}
      />
      {value.opens !== null && (
        <>
          <div className={s.grid}>
            <Text
              type="time"
              label="Apertura"
              v={value.opens}
              required
              set={(opens) => set({ ...value, opens })}
            />
            <Text
              type="time"
              label="Cierre"
              required
              v={value.closes}
              set={(closes) => set({ ...value, closes })}
            />
          </div>
          {value.closes && value.closes < value.opens && (
            <small>Termina al día siguiente.</small>
          )}
        </>
      )}
    </>
  );
}
export function Shop({ value: v, patch, now }: Form<Business>) {
  return (
    <>
      <div className={s.block}>
        <h2>Identidad y contacto</h2><Assignment slot="social" dirty={()=>patch({})}/>
        <div className={s.grid}>
          {(
            [
              ["name", "Nombre comercial"],
              ["phone", "Teléfono visible"],
              ["instagram", "Usuario de Instagram sin @"],
              ["tiktok", "Usuario de TikTok sin @"],
              ["facebook", "Nombre en Facebook"],
              ["facebook_url", "Enlace de Facebook"],
              ["map_url", "Enlace de Google Maps"],
            ] as const
          ).map(([k, label]) => (
            <Text
              key={k}
              required
              label={label}
              type={k.endsWith("url") ? "url" : "text"}
              v={v[k]}
              set={(x) => patch({ [k]: x })}
            />
          ))}
          <Text
            label="WhatsApp con código de país"
            type="tel"
            required
            v={v.whatsapp.replace("https://wa.me/", "")}
            set={(x) => patch({ whatsapp: "https://wa.me/" + x.replace(/\D/g, "") })}
          />
        </div>
        <Text label="Dirección" required v={v.address} set={(address) => patch({ address })} />
        <Text
          label="Contacto adicional"
          area
          v={v.contact}
          set={(contact) => patch({ contact })}
        />
      </div>
      <div className={s.block}>
        <div className={s.actions}>
          <h2>Horario semanal</h2>
          <span className={s.pill}>{storeStatus(v, now)}</span>
        </div>
        <label>
          Estado del establecimiento
          <select
            value={v.manual}
            onChange={(e) => patch({ manual: e.target.value as Business["manual"] })}
          >
            <option value="auto">Automático · hora de Querétaro</option>
            <option value="open">Forzar abierto</option>
            <option value="closed">Forzar cerrado</option>
          </select>
        </label>
        <p>
          El estado manual tiene prioridad sobre horarios y cierres. No bloquea las consultas
          por WhatsApp.
        </p>
        <div className={s.grid}>
          {v.hours.map((d, i) => (
            <div key={i} className={s.rule}>
              <b>{weekdays[i]}</b>
              <Day value={d} set={(h) => patch({ hours: replace(v.hours, i, h) })} />
            </div>
          ))}
        </div>
      </div>
      <div className={s.block}>
        <h2>Festivos y excepciones</h2>
        <p>La fecha especial sustituye todo el día, incluida la madrugada.</p>
        {v.special.map((d, i) => (
          <div className={s.block} key={i}>
            <Text
              label="Fecha"
              type="date"
              required
              v={d.date}
              set={(date) => patch({ special: replace(v.special, i, { date }) })}
            />
            <Text
              label="Motivo"
              v={d.note}
              set={(note) => patch({ special: replace(v.special, i, { note }) })}
            />
            <Day value={d} set={(h) => patch({ special: replace(v.special, i, h) })} />
            <Add
              label="Quitar excepción"
              click={() => patch({ special: v.special.filter((_, j) => j !== i) })}
            />
          </div>
        ))}
        <Add
          label="Añadir fecha especial"
          click={() =>
            patch({
              special: [...v.special, { date: "", note: "", opens: null, closes: null }],
            })
          }
        />
        <h2>Cierre temporal</h2>
        <p>Deja ambos límites vacíos para cancelar el cierre.</p>
        <Dates value={v.closure} patch={(x) => patch({ closure: { ...v.closure, ...x } })} />
        <Text
          label="Aviso de cierre"
          v={v.closure.message}
          set={(message) => patch({ closure: { ...v.closure, message } })}
        />
      </div>
    </>
  );
}
export function Service({ value: v, patch }: Form<Delivery>) {
  return (
    <div className={s.block}>
      <h2>Modalidades de pedido</h2>
      <div className={s.actions}>
        <Check label="Recoger en sucursal" v={v.pickup} set={(pickup) => patch({ pickup })} />
        <Check
          label="Servicio a domicilio"
          v={v.delivery}
          set={(delivery) => patch({ delivery })}
        />
      </div>
      {!v.pickup && !v.delivery && (
        <div className={s.note}>Ambas modalidades quedarán suspendidas.</div>
      )}
      <p>
        Importes en MXN sobre el total después de descuentos. Sin costo definido, se cotiza por
        WhatsApp. Cero indica envío gratis.
      </p>
      <div className={s.grid}>
        <NumberBox
          label="Pedido mínimo a domicilio"
          v={v.minimum}
          set={(minimum) => patch({ minimum })}
        />
        <NumberBox label="Envío gratis desde" v={v.free} set={(free) => patch({ free })} />
        <NumberBox label="Costo de envío" v={v.cost} set={(cost) => patch({ cost })} />
      </div>
      <Text area label="Cobertura" v={v.coverage} set={(coverage) => patch({ coverage })} />
      <Text area label="Condiciones del envío" v={v.terms} set={(terms) => patch({ terms })} />
      <Text
        label="Aviso cuando no haya reparto"
        v={v.notice}
        set={(notice) => patch({ notice })}
      />
    </div>
  );
}
export function Song({ value: v, site, patch }: Form<Music>) {
  const player = useRef<HTMLAudioElement | null>(null);
  const song = site.multimedia.find((m) => m.id === v.audio);
  return (
    <div className={s.two}>
      <div className={s.block}>
        <h2>Reproductor de la tienda</h2>
        <Check
          label="Mostrar la marquesina"
          v={v.enabled}
          set={(enabled) => patch({ enabled })}
        />
        <Text
          label="Nombre de la canción"
          required
          v={v.title}
          set={(title) => patch({ title })}
        />
        <Pick
          destination="song" kind="audio"
          id={v.audio}
          site={site}
          required
          set={(audio) => patch({ audio })}
        />
        <label>
          Volumen inicial · {v.volume} %
          <input
            type="range"
            min={0}
            max={100}
            value={v.volume}
            onChange={(e) => {
              const volume = +e.target.value;
              patch({ volume });
              if (player.current) player.current.volume = volume / 100;
            }}
          />
        </label>
        <p>
          La canción solo sonará cuando el visitante pulse reproducir. Sube archivos MP3 desde{" "}
          <a href="/admin/multimedia">Multimedia</a>.
        </p>
      </div>
      <div className={s.preview}>
        <MusicNote />
        <h3>Sintoniza la feria</h3>
        <p>{v.title}</p>
        {song && (
          <audio
            key={song.id}
            ref={player}
            onPlay={(e) => {
              e.currentTarget.volume = v.volume / 100;
            }}
            controls
            preload="none"
            src={song.path.replace("/media/files/", "/admin/archivos/")}
          />
        )}
        <small>{v.enabled ? "Visible al guardar" : "Oculto en tienda"}</small>
      </div>
    </div>
  );
}

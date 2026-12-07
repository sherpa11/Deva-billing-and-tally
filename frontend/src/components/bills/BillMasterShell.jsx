import React from 'react';
import { resolveBillSettings, formatBillRupees } from './billUtils';

const BRAND_GREEN = '#164e1c';
const PILL_GREEN = '#dff7b8';
const WAVE_GREEN = '#e2f7c5';

/**
 * BillMasterShell - Unified Master Reference Bill Template
 * Used by both BuyerBillPad and SupplierBillPad so business details from Settings,
 * Tamil 'உ' auspicious header, green borders, DEVA logo, aligned Name/Date row,
 * 4-column table (without ₹ or paisa), and footer note remain 100% consistent.
 *
 * Exact canvas dimensions: 144mm x 204mm (723:1024 A5 portrait ratio, fills 148x210mm A5 cleanly).
 */
const BillMasterShell = React.forwardRef(({
  id,
  className,
  settings = {},
  billNumberLabel = '',
  partyName = '',
  partyPhone = '',
  dateFormatted = '',
  items = [],
  defaultItemDesc = 'தக்காளி பெட்டி',
  padNumber = '54',
  summarySection
}, ref) => {
  const s = resolveBillSettings(settings);

  return (
    <div
      ref={ref}
      id={id}
      className={className}
      style={{
        position: 'relative',
        width: '144mm',
        minWidth: '144mm',
        height: '204mm',
        minHeight: '204mm',
        maxWidth: '144mm',
        maxHeight: '204mm',
        flexShrink: 0,
        margin: '0 auto',
        padding: 0,
        boxSizing: 'border-box',
        overflow: 'hidden',
        backgroundColor: '#ffffff',
        fontFamily: '"Noto Sans Tamil", "Mukta Malar", sans-serif',
        userSelect: 'none',
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact'
      }}
    >
      {/* Open White Sheet Canvas (No enclosing rounded outer border - matches old physical printed bill) */}
      <div
        style={{
          width: '100%',
          height: '100%',
          padding: '4px 8px 6px 8px',
          boxSizing: 'border-box',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* 1. TOP TAMIL AUSPICIOUS LETTER "உ" */}
        <div
          style={{
            width: '100%',
            textAlign: 'center',
            paddingTop: '1px',
            paddingBottom: '0px',
            lineHeight: 1.05,
            flexShrink: 0
          }}
        >
          <span
            style={{
              fontFamily: '"Noto Sans Tamil", "Mukta Malar", sans-serif',
              fontSize: '14px',
              fontWeight: 700,
              color: BRAND_GREEN
            }}
          >
            உ
          </span>
        </div>

        {/* 2. BUSINESS HEADER (Logo Left | Centered Store Name, Tagline, Address | Phones + எண் : 54 Right) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '1px 4px 3px 4px',
            flexShrink: 0
          }}
        >
          {/* DEVA Logo Box (Left) */}
          <div
            style={{
              width: '66px',
              height: '66px',
              flexShrink: 0,
              border: `1.5px solid ${BRAND_GREEN}`,
              borderRadius: '10px',
              backgroundColor: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '3px',
              boxSizing: 'border-box',
              overflow: 'hidden'
            }}
          >
            <img
              src="/deva-logo.png"
              alt="DEVA Logo"
              loading="eager"
              fetchpriority="high"
              decoding="sync"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block'
              }}
            />
          </div>

          {/* Centered Business Text Column (Available header area between Logo & Phones) */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center'
            }}
          >
            <div
              style={{
                width: '100%',
                fontSize: s.storeName.length > 16 ? '19px' : '25px',
                fontWeight: 800,
                color: '#0b2910',
                lineHeight: 1.12,
                letterSpacing: '-0.4px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                textAlign: 'center'
              }}
            >
              {s.storeName}
            </div>

            {s.tagline && (
              <div
                style={{
                  marginTop: '2px',
                  maxWidth: '100%',
                  borderBottom: `1.5px solid ${BRAND_GREEN}`,
                  padding: '0 8px 2px 8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#0f172a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.2,
                  textAlign: 'center',
                  boxSizing: 'border-box'
                }}
              >
                {s.tagline}
              </div>
            )}

            {s.address && (
              <div
                style={{
                  marginTop: '3px',
                  width: '100%',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#0f172a',
                  lineHeight: 1.25,
                  letterSpacing: '-0.15px',
                  textAlign: 'center',
                  wordBreak: 'break-word'
                }}
              >
                {s.address}
              </div>
            )}
          </div>

          {/* Right Contact Column (Phones + எண் : 54) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              justifyContent: 'center',
              flexShrink: 0,
              gap: '3px'
            }}
          >
            {(s.phone1 || s.phone2) && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  paddingLeft: '7px',
                  borderLeft: '1.6px solid #0f172a'
                }}
              >
                {/* Circular Green Phone Icon */}
                <div
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    backgroundColor: '#0b2910',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
                    <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.21 2.2z" />
                  </svg>
                </div>

                <div
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: '#0f172a',
                    lineHeight: 1.18,
                    textAlign: 'right'
                  }}
                >
                  {s.phone1 && <div>{s.phone1}</div>}
                  {s.phone2 && <div>{s.phone2}</div>}
                </div>
              </div>
            )}

            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: '#0f172a',
                lineHeight: 1.15,
                textAlign: 'right'
              }}
            >
              எண் : {padNumber}
            </div>
          </div>
        </div>

        {/* 3. DECORATIVE LIGHT-GREEN CURVE BANNER & PROPRIETOR PILL */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            overflow: 'hidden'
          }}
        >
          <svg
            viewBox="0 0 500 32"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none'
            }}
            aria-hidden="true"
          >
            <path
              d="M0,4 Q120,28 250,12 T500,6 L500,24 Q380,2 250,20 T0,22 Z"
              fill={WAVE_GREEN}
              opacity="0.75"
            />
          </svg>

          {s.proprietor && (
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                backgroundColor: PILL_GREEN,
                borderRadius: '999px',
                padding: '2px 14px',
                fontSize: '11.5px',
                fontWeight: 800,
                lineHeight: 1.25,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <span style={{ color: '#0f172a', fontFamily: 'Inter, system-ui, sans-serif' }}>Prop:</span>
              <span style={{ color: '#dc2626' }}>{s.proprietor}</span>
            </div>
          )}
        </div>

        {/* 4. BILL NO, PARTY NAME & DATE ROW */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '14px',
            padding: '2px 6px 5px 6px',
            flexShrink: 0
          }}
        >
          {/* Left: Bill No above திரு : Name */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '2px'
            }}
          >
            {billNumberLabel && (
              <div
                style={{
                  fontFamily: 'Inter, system-ui, sans-serif',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: BRAND_GREEN,
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap'
                }}
              >
                Bill No: {billNumberLabel}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                minWidth: 0
              }}
            >
              <span
                style={{
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: '#0f172a',
                  flexShrink: 0,
                  lineHeight: 1.25
                }}
              >
                திரு :
              </span>
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#0f172a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: 1.25,
                  letterSpacing: '-0.2px'
                }}
              >
                {partyName}{partyPhone ? ` (${partyPhone})` : ''}
              </span>
            </div>
          </div>

          {/* Right: தேதி : Date */}
          <div
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span
              style={{
                fontSize: '13.5px',
                fontWeight: 700,
                color: '#0f172a',
                lineHeight: 1.25
              }}
            >
              தேதி :
            </span>
            <span
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '14px',
                fontWeight: 700,
                color: '#0f172a',
                lineHeight: 1.25,
                letterSpacing: '-0.2px'
              }}
            >
              {dateFormatted}
            </span>
          </div>
        </div>

        {/* 5. MAIN 4-COLUMN ITEMS TABLE (Thin green border matching physical bill pad) */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            margin: '0 4px',
            border: `1.5px solid ${BRAND_GREEN}`,
            borderRadius: '8px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#ffffff'
          }}
        >
          {/* Table Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'stretch',
              height: '35px',
              flexShrink: 0,
              borderBottom: `1.5px solid ${BRAND_GREEN}`,
              backgroundColor: '#ffffff'
            }}
          >
            <div
              style={{
                width: '14.0%',
                borderRight: `1.5px solid ${BRAND_GREEN}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '13.5px',
                fontWeight: 700,
                color: '#0f172a',
                boxSizing: 'border-box'
              }}
            >
              விலை
            </div>
            <div
              style={{
                width: '49.5%',
                borderRight: `1.5px solid ${BRAND_GREEN}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                fontWeight: 700,
                color: '#0f172a',
                boxSizing: 'border-box'
              }}
            >
              விவரம்
            </div>
            <div
              style={{
                width: '14.0%',
                borderRight: `1.5px solid ${BRAND_GREEN}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12.5px',
                fontWeight: 700,
                color: '#0f172a',
                whiteSpace: 'nowrap',
                boxSizing: 'border-box'
              }}
            >
              எண்ணம்
            </div>
            <div
              style={{
                width: '22.5%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12.5px',
                fontWeight: 700,
                color: '#0f172a',
                lineHeight: 1.15,
                boxSizing: 'border-box'
              }}
            >
              <span>மொத்தம்</span>
              <span style={{ fontSize: '11px', fontWeight: 700 }}>ரூ.</span>
            </div>
          </div>

          {/* Table Body with full-height vertical dividers */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Full-height column divider lines */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                pointerEvents: 'none',
                zIndex: 1
              }}
              aria-hidden="true"
            >
              <div style={{ width: '14.0%', borderRight: `1.5px solid ${BRAND_GREEN}`, height: '100%', boxSizing: 'border-box' }} />
              <div style={{ width: '49.5%', borderRight: `1.5px solid ${BRAND_GREEN}`, height: '100%', boxSizing: 'border-box' }} />
              <div style={{ width: '14.0%', borderRight: `1.5px solid ${BRAND_GREEN}`, height: '100%', boxSizing: 'border-box' }} />
              <div style={{ width: '22.5%', height: '100%', boxSizing: 'border-box' }} />
            </div>

            {/* Dynamic Item Rows */}
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                paddingTop: items.length > 8 ? '6px' : '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: items.length > 8 ? '2px' : '7px'
              }}
            >
              {items.map((it, idx) => {
                const rateVal = it.rate || it.ratePerBigBox || 0;
                const qtyVal = it.quantity || it.bigEquivalent || it.bigBoxes || it.smallBoxes || '—';
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      minHeight: items.length > 8 ? '25px' : '32px',
                      width: '100%',
                      boxSizing: 'border-box'
                    }}
                  >
                    {/* Col 1: Rate (No ₹) */}
                    <div
                      style={{
                        width: '14.0%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'Inter, system-ui, sans-serif',
                        fontSize: '14.5px',
                        fontWeight: 700,
                        color: '#0f172a',
                        boxSizing: 'border-box'
                      }}
                    >
                      {rateVal > 0 ? formatBillRupees(rateVal) : '—'}
                    </div>

                    {/* Col 2: Description */}
                    <div
                      style={{
                        width: '49.5%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        paddingLeft: '10px',
                        paddingRight: '6px',
                        boxSizing: 'border-box',
                        overflow: 'hidden'
                      }}
                    >
                      <span
                        style={{
                          fontSize: '13.5px',
                          fontWeight: 700,
                          color: '#0f172a',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          lineHeight: 1.3
                        }}
                      >
                        {it.description || defaultItemDesc}
                      </span>
                    </div>

                    {/* Col 3: Quantity */}
                    <div
                      style={{
                        width: '14.0%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'Inter, system-ui, sans-serif',
                        fontSize: '15px',
                        fontWeight: 700,
                        color: '#0f172a',
                        boxSizing: 'border-box'
                      }}
                    >
                      {qtyVal}
                    </div>

                    {/* Col 4: Whole Rupee Amount (No ₹, No paisa, No decimals) */}
                    <div
                      style={{
                        width: '22.5%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        paddingRight: '14px',
                        fontFamily: 'Inter, system-ui, sans-serif',
                        fontSize: '15px',
                        fontWeight: 700,
                        color: '#0f172a',
                        letterSpacing: '-0.2px',
                        boxSizing: 'border-box'
                      }}
                    >
                      {formatBillRupees(it.amount)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 6. BOTTOM SUMMARY SECTION (Custom per Buyer / Supplier) */}
        <div style={{ flexShrink: 0 }}>
          {summarySection}
        </div>

        {/* 7. DYNAMIC FOOTER NOTE */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 8px 4px 8px',
            flexShrink: 0
          }}
        >
          <div style={{ flex: 1, height: '1.5px', backgroundColor: BRAND_GREEN }} />
          <span
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: '#0f172a',
              whiteSpace: 'nowrap',
              lineHeight: 1.2
            }}
          >
            {s.footerNote}
          </span>
          <div style={{ flex: 1, height: '1.5px', backgroundColor: BRAND_GREEN }} />
        </div>
      </div>
    </div>
  );
});

BillMasterShell.displayName = 'BillMasterShell';

export default BillMasterShell;

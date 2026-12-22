# Connect the eSSL X990-C punching machine to G-TEC HRMS

## What the photos show

- **Serial number:** `OIN7030057031400551`
- **Machine address:** 192.168.0.250 (mask 255.255.255.0, DHCP off). This PC is 192.168.0.118, so both are on the same office network. The machine answered a ping from this PC in 1 ms.
- **Firmware:** it has "Push Service" (Ver 2.0.3), which is what the app needs to receive punches. The ADMS menu is there but empty: Server Address 0.0.0.0, port 8081.

## Step 1: Add the machine in the app (on this PC)

1. Open http://localhost:3000 and click the **Super Admin** demo button.
2. Go to **Attendance → Devices → New** and fill in:
   - **Name:** `Office punching machine`
   - **Serial:** `OIN7030057031400551`
   - **Location:** your office
   - **Point:** `both`
3. Save.

## Step 2: On the machine

1. Go to **Menu → Comm. → ADMS** (the screen in the 4th photo).
2. Change only two fields:
   - **Server Address:** `192.168.0.118`
   - **Server port:** `3000`
3. Leave **Enable Domain Name** and **Enable Proxy Server** OFF.
4. Save, then switch the machine off and on.
5. Leave the Ethernet screen and the RS485/USB settings as they are.

## Step 3: Check it

- **Connection:** within about a minute, the machine should show as **Online** under **Attendance → Devices**.
- **Old punches:** on its first connection, the machine sends every punch it has stored, old ones included. They show as **unmapped** until Step 4 is done. This is expected.
- **New punch:** punch a finger, and it should appear under **Attendance → Entry / Exit** for today.

## Step 4: Link each employee

1. On the machine, open **Menu → User Mgt** to see each person's user ID number.
2. In the app, open each employee, go to the **HR Settings** tab, and put that number in **Biometric device user ID**.

## If it stays offline

The first character of the serial in the photo could be the letter O or the number zero. When the machine connects with a serial the app doesn't recognise, the app writes the exact serial it received to the server log (a line starting `iclock: Unknown device serial SN=...`). Put that exact serial in the device's **Serial** field.

## Limits to know

- **Going live:** the production app refuses the machine until the office's public IP is in `ICLOCK_ALLOWED_IPS`. This PC's `npm run dev` is not affected.
- **Running app:** this only works while this PC is on and the app is running. The machine stores punches while the PC is off and sends them later.
- **Address change:** if this PC's address changes from 192.168.0.118, the machine stops connecting. Reserve that address for this PC in the router.

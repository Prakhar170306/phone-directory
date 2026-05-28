// Nexora — Seed Contacts Script
// Adds all 50 contacts from the provided list with realistic random data

const contacts = [
  { first_name: 'Manas', last_name: 'Patidar' },
  { first_name: 'Mayur', last_name: 'Solanki' },
  { first_name: 'Navneet', last_name: 'Rathor' },
  { first_name: 'Nirmal Kumar', last_name: 'Sawner' },
  { first_name: 'Nishika', last_name: 'Jain' },
  { first_name: 'Nitee', last_name: 'Sahu' },
  { first_name: 'Nitya', last_name: 'Sharma' },
  { first_name: 'Om', last_name: 'Chaturvedi' },
  { first_name: 'Palak', last_name: 'Dhakad' },
  { first_name: 'Paranjay', last_name: 'Rathore' },
  { first_name: 'Piyush', last_name: 'Pal' },
  { first_name: 'Pragya', last_name: 'Gonekar' },
];

const cities = ['Indore', 'Bhopal', 'Delhi', 'Mumbai', 'Pune', 'Jaipur', 'Lucknow', 'Nagpur', 'Surat', 'Ahmedabad', 'Kanpur', 'Agra', 'Varanasi', 'Udaipur', 'Raipur'];
const companies = ['TechSoft Pvt Ltd', 'InfoSys', 'Wipro', 'TCS', 'HCL Technologies', 'Cognizant', 'Accenture', 'Capgemini', 'Hexaware', 'Mphasis', 'Zensar', 'NIIT Technologies'];
const categories = ['Personal', 'Work', 'Family', 'Friends'];
const addresses = ['12 MG Road', '45 Nehru Nagar', '78 Gandhi Chowk', '3 Sitlamata Bazaar', '101 Vijay Nagar', '22 Sapna Sangeeta', '9 AB Road', '55 Palasia', '6 Bhawarkuan', '37 Scheme 54'];
const maleFirstNames = ['Abhiraj', 'Adarsh', 'Aditya', 'Ankit', 'Anuj', 'Arnav', 'Aryaman', 'Atharva', 'Ayush', 'Bhavishya Singh', 'Divyansh', 'Gaurav', 'Gourav', 'Harsh', 'Ishant', 'Kamlesh', 'Kanak', 'Manas', 'Mayur', 'Navneet', 'Nirmal Kumar', 'Om', 'Paranjay', 'Piyush'];

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomPhone() {
  const prefixes = ['7', '8', '9'];
  const prefix = rand(prefixes);
  const rest = Math.floor(Math.random() * 900000000 + 100000000).toString().slice(0, 9);
  return `+91 ${prefix}${rest.slice(0, 4)} ${rest.slice(4, 9)}`;
}

function randomEmail(first, last) {
  const clean = (s) => s.toLowerCase().replace(/\s+/g, '.');
  const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'rediffmail.com', 'icloud.com'];
  return `${clean(first)}.${clean(last)}${Math.floor(Math.random() * 99) + 1}@${rand(domains)}`;
}

function randomAge() {
  return 18 + Math.floor(Math.random() * 22); // 18-40
}

async function seedContacts() {
  let added = 0;
  let skipped = 0;

  for (const c of contacts) {
    const category = rand(categories);
    const city = rand(cities);
    const company = category === 'Work' ? rand(companies) : '';
    const address = `${rand(addresses)}, ${city}`;
    const phone = randomPhone();
    const email = randomEmail(c.first_name, c.last_name);
    const age = randomAge();
    const notes = `Age: ${age}`;

    const payload = {
      first_name: c.first_name,
      last_name: c.last_name,
      phone,
      email,
      category,
      company,
      city,
      address,
      notes,
    };

    try {
      const res = await fetch('http://localhost:3000/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        added++;
        console.log(`✅ Added: ${c.first_name} ${c.last_name} (${phone})`);
      } else {
        skipped++;
        console.warn(`⚠️  Skipped: ${c.first_name} ${c.last_name} — ${data.error}`);
      }
    } catch (err) {
      skipped++;
      console.error(`❌ Error for ${c.first_name} ${c.last_name}:`, err.message);
    }
  }

  console.log(`\n🎉 Done! Added: ${added}, Skipped: ${skipped}`);
}

seedContacts();

"""ICAO aircraft type code -> (display name, silhouette category)."""

CATEGORIES = ("narrow", "wide", "regional", "turboprop", "bizjet", "light", "heli", "other")

_N, _W, _R, _T, _B, _L, _H = "narrow", "wide", "regional", "turboprop", "bizjet", "light", "heli"

TYPES = {
    # Airbus narrowbody
    "A318": ("Airbus A318", _N), "A319": ("Airbus A319", _N), "A320": ("Airbus A320", _N),
    "A321": ("Airbus A321", _N), "A19N": ("Airbus A319neo", _N), "A20N": ("Airbus A320neo", _N),
    "A21N": ("Airbus A321neo", _N),
    # Airbus widebody
    "A306": ("Airbus A300-600", _W), "A310": ("Airbus A310", _W), "A332": ("Airbus A330-200", _W),
    "A333": ("Airbus A330-300", _W), "A338": ("Airbus A330-800", _W), "A339": ("Airbus A330-900", _W),
    "A342": ("Airbus A340-200", _W), "A343": ("Airbus A340-300", _W), "A345": ("Airbus A340-500", _W),
    "A346": ("Airbus A340-600", _W), "A359": ("Airbus A350-900", _W), "A35K": ("Airbus A350-1000", _W),
    "A388": ("Airbus A380-800", _W), "BCS1": ("Airbus A220-100", _N), "BCS3": ("Airbus A220-300", _N),
    "A225": ("Antonov An-225", "other"), "A124": ("Antonov An-124", "other"),
    "BLCF": ("Boeing 747 Dreamlifter", _W), "BSCA": ("Boeing 747 Shuttle Carrier", _W),
    # Boeing narrowbody
    "B712": ("Boeing 717-200", _N), "B721": ("Boeing 727-100", _N), "B722": ("Boeing 727-200", _N),
    "B732": ("Boeing 737-200", _N), "B733": ("Boeing 737-300", _N), "B734": ("Boeing 737-400", _N),
    "B735": ("Boeing 737-500", _N), "B736": ("Boeing 737-600", _N), "B737": ("Boeing 737-700", _N),
    "B738": ("Boeing 737-800", _N), "B739": ("Boeing 737-900", _N), "B37M": ("Boeing 737 MAX 7", _N),
    "B38M": ("Boeing 737 MAX 8", _N), "B39M": ("Boeing 737 MAX 9", _N), "B3XM": ("Boeing 737 MAX 10", _N),
    "B752": ("Boeing 757-200", _N), "B753": ("Boeing 757-300", _N), "MD80": ("McDonnell Douglas MD-80", _N),
    "MD81": ("McDonnell Douglas MD-81", _N), "MD82": ("McDonnell Douglas MD-82", _N),
    "MD83": ("McDonnell Douglas MD-83", _N), "MD87": ("McDonnell Douglas MD-87", _N),
    "MD88": ("McDonnell Douglas MD-88", _N), "MD90": ("McDonnell Douglas MD-90", _N),
    "DC93": ("Douglas DC-9-30", _N), "DC95": ("Douglas DC-9-50", _N),
    "C919": ("COMAC C919", _N), "SU95": ("Sukhoi Superjet 100", _R),
    # Boeing widebody
    "B741": ("Boeing 747-100", _W), "B742": ("Boeing 747-200", _W), "B743": ("Boeing 747-300", _W),
    "B744": ("Boeing 747-400", _W), "B748": ("Boeing 747-8", _W), "B762": ("Boeing 767-200", _W),
    "B763": ("Boeing 767-300", _W), "B764": ("Boeing 767-400", _W), "B772": ("Boeing 777-200", _W),
    "B77L": ("Boeing 777-200LR", _W), "B773": ("Boeing 777-300", _W), "B77W": ("Boeing 777-300ER", _W),
    "B778": ("Boeing 777-8", _W), "B779": ("Boeing 777-9", _W), "B788": ("Boeing 787-8", _W),
    "B789": ("Boeing 787-9", _W), "B78X": ("Boeing 787-10", _W), "MD11": ("McDonnell Douglas MD-11", _W),
    "DC10": ("McDonnell Douglas DC-10", _W), "IL96": ("Ilyushin Il-96", _W),
    # Regional jets
    "CRJ1": ("Bombardier CRJ100", _R), "CRJ2": ("Bombardier CRJ200", _R), "CRJ7": ("Bombardier CRJ700", _R),
    "CRJ9": ("Bombardier CRJ900", _R), "CRJX": ("Bombardier CRJ1000", _R),
    "E135": ("Embraer ERJ-135", _R), "E145": ("Embraer ERJ-145", _R), "E170": ("Embraer E170", _R),
    "E75L": ("Embraer E175", _R), "E75S": ("Embraer E175", _R), "E190": ("Embraer E190", _R),
    "E195": ("Embraer E195", _R), "E290": ("Embraer E190-E2", _R), "E295": ("Embraer E195-E2", _R),
    "AR85": ("Avro RJ85", _R), "RJ1H": ("Avro RJ100", _R), "B461": ("BAe 146-100", _R),
    "B462": ("BAe 146-200", _R), "B463": ("BAe 146-300", _R), "F100": ("Fokker 100", _R),
    "F70": ("Fokker 70", _R),
    # Turboprops
    "AT43": ("ATR 42-300", _T), "AT45": ("ATR 42-500", _T), "AT72": ("ATR 72-200", _T),
    "AT75": ("ATR 72-500", _T), "AT76": ("ATR 72-600", _T), "DH8A": ("Dash 8-100", _T),
    "DH8B": ("Dash 8-200", _T), "DH8C": ("Dash 8-300", _T), "DH8D": ("Dash 8 Q400", _T),
    "SF34": ("Saab 340", _T), "SB20": ("Saab 2000", _T), "JS32": ("BAe Jetstream 32", _T),
    "JS41": ("BAe Jetstream 41", _T), "E120": ("Embraer Brasilia", _T), "B190": ("Beechcraft 1900", _T),
    "SW4": ("Fairchild Metroliner", _T), "D328": ("Dornier 328", _T), "C208": ("Cessna 208 Caravan", _T),
    "PC12": ("Pilatus PC-12", _T), "PC24": ("Pilatus PC-24", _B), "BE20": ("Beechcraft King Air 200", _T),
    "BE9L": ("Beechcraft King Air 90", _T), "BE9T": ("Beechcraft King Air F90", _T),
    "B350": ("Beechcraft King Air 350", _T), "TBM7": ("Daher TBM 700", _T), "TBM8": ("Daher TBM 850", _T),
    "TBM9": ("Daher TBM 900", _T), "P46T": ("Piper Malibu Meridian", _T), "C441": ("Cessna 441 Conquest", _T),
    "C130": ("Lockheed C-130 Hercules", _T), "DHC6": ("DHC-6 Twin Otter", _T), "AN32": ("Antonov An-32", _T),
    # Business jets
    "C25A": ("Cessna CitationJet CJ2", _B), "C25B": ("Cessna CitationJet CJ3", _B),
    "C25C": ("Cessna CitationJet CJ4", _B), "C510": ("Cessna Citation Mustang", _B),
    "C525": ("Cessna CitationJet", _B), "C550": ("Cessna Citation II", _B),
    "C560": ("Cessna Citation V", _B), "C56X": ("Cessna Citation Excel", _B),
    "C680": ("Cessna Citation Sovereign", _B), "C68A": ("Cessna Citation Latitude", _B),
    "C700": ("Cessna Citation Longitude", _B), "C750": ("Cessna Citation X", _B),
    "E50P": ("Embraer Phenom 100", _B), "E55P": ("Embraer Phenom 300", _B),
    "E545": ("Embraer Legacy 450", _B), "E550": ("Embraer Legacy 500", _B),
    "GLF2": ("Gulfstream II", _B), "GLF3": ("Gulfstream III", _B), "GLF4": ("Gulfstream IV", _B),
    "GLF5": ("Gulfstream V", _B), "GLF6": ("Gulfstream G650", _B), "GL5T": ("Bombardier Global 5000", _B),
    "GL6T": ("Bombardier Global 6000", _B), "GL7T": ("Bombardier Global 7500", _B),
    "GALX": ("Gulfstream G200", _B), "G280": ("Gulfstream G280", _B),
    "CL30": ("Bombardier Challenger 300", _B), "CL35": ("Bombardier Challenger 350", _B),
    "CL60": ("Bombardier Challenger 600", _B), "FA7X": ("Dassault Falcon 7X", _B),
    "FA8X": ("Dassault Falcon 8X", _B), "FA50": ("Dassault Falcon 50", _B),
    "F900": ("Dassault Falcon 900", _B), "F2TH": ("Dassault Falcon 2000", _B),
    "LJ35": ("Learjet 35", _B), "LJ45": ("Learjet 45", _B), "LJ60": ("Learjet 60", _B),
    "LJ75": ("Learjet 75", _B), "H25B": ("Hawker 800", _B), "HDJT": ("Honda HondaJet", _B),
    "PRM1": ("Beechcraft Premier I", _B), "BE40": ("Beechjet 400", _B), "SF50": ("Cirrus Vision Jet", _B),
    # Light piston / single engine
    "C150": ("Cessna 150", _L), "C152": ("Cessna 152", _L), "C172": ("Cessna 172 Skyhawk", _L),
    "C177": ("Cessna 177 Cardinal", _L), "C182": ("Cessna 182 Skylane", _L), "C206": ("Cessna 206", _L),
    "C210": ("Cessna 210 Centurion", _L), "C310": ("Cessna 310", _L), "C340": ("Cessna 340", _L),
    "C421": ("Cessna 421", _L), "PA28": ("Piper PA-28 Cherokee", _L), "P28A": ("Piper Cherokee", _L),
    "P28R": ("Piper Arrow", _L), "PA32": ("Piper Cherokee Six", _L), "PA34": ("Piper Seneca", _L),
    "PA44": ("Piper Seminole", _L), "PA46": ("Piper Malibu", _L), "SR20": ("Cirrus SR20", _L),
    "SR22": ("Cirrus SR22", _L), "S22T": ("Cirrus SR22T", _L), "BE33": ("Beechcraft Bonanza 33", _L),
    "BE35": ("Beechcraft Bonanza 35", _L), "BE36": ("Beechcraft Bonanza 36", _L),
    "BE55": ("Beechcraft Baron 55", _L), "BE58": ("Beechcraft Baron 58", _L),
    "M20P": ("Mooney M20", _L), "M20T": ("Mooney M20 Turbo", _L), "DA40": ("Diamond DA40", _L),
    "DA42": ("Diamond DA42", _L), "DA62": ("Diamond DA62", _L), "AA5": ("Grumman Tiger", _L),
    "RV7": ("Van's RV-7", _L), "T34P": ("Beechcraft T-34 Mentor", _L), "COZY": ("Cozy MK IV", _L),
    # Helicopters
    "R22": ("Robinson R22", _H), "R44": ("Robinson R44", _H), "R66": ("Robinson R66", _H),
    "EC20": ("Eurocopter EC120", _H), "EC30": ("Eurocopter EC130", _H), "EC35": ("Eurocopter EC135", _H),
    "EC45": ("Airbus H145", _H), "EC55": ("Eurocopter EC155", _H), "AS50": ("Eurocopter AS350", _H),
    "AS55": ("Eurocopter AS355", _H), "B06": ("Bell 206 JetRanger", _H), "B407": ("Bell 407", _H),
    "B412": ("Bell 412", _H), "B429": ("Bell 429", _H), "B505": ("Bell 505", _H),
    "H60": ("Sikorsky UH-60 Black Hawk", _H), "S76": ("Sikorsky S-76", _H), "S92": ("Sikorsky S-92", _H),
    "A109": ("Agusta A109", _H), "A119": ("Agusta A119", _H), "A139": ("AgustaWestland AW139", _H),
    "H500": ("MD 500", _H), "MD52": ("MD 520N", _H), "EXPL": ("MD Explorer", _H),
    "H47": ("Boeing CH-47 Chinook", _H), "H64": ("Boeing AH-64 Apache", _H),
}

_EMITTER_CATEGORY = {"A1": "light", "A2": "regional", "A3": "narrow", "A4": "narrow",
                     "A5": "wide", "A7": "heli"}


def lookup(type_code, emitter_category=None):
    """Return (type_name, category) for an ICAO type code.

    Unknown code => name None; category guessed from the ADS-B emitter category,
    else "other".
    """
    code = type_code.strip().upper() if isinstance(type_code, str) else None
    if code and code in TYPES:
        return TYPES[code]
    return None, _EMITTER_CATEGORY.get(emitter_category, "other")
